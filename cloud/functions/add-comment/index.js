const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

// 云函数入口函数
exports.main = async (event, context) => {
  const startTime = Date.now()
  
  try {
    const { modelId, content } = event
    
    // 验证必要参数
    if (!modelId || !content) {
      return {
        success: false,
        error: '参数不完整：缺少 modelId 或 content'
      }
    }

    // 获取微信上下文以获取真实用户信息
    const wxContext = cloud.getWXContext()
    
    if (!wxContext || !wxContext.OPENID) {
      return {
        success: false,
        error: '用户身份验证失败'
      }
    }

    // 通过 openId 查找用户记录
    const userRecord = await _getUserByOpenId(wxContext.OPENID)
    
    if (!userRecord) {
      // 如果没有找到用户记录，创建一个临时用户记录
      const tempUser = await _createTempUser(wxContext.OPENID, wxContext.APPID)
      if (!tempUser) {
        return {
          success: false,
          error: '用户身份验证失败，无法创建用户记录'
        }
      }
      
      // 使用临时用户创建评论
      return await _createComment(modelId, content, tempUser)
    }

    // 验证用户状态
    if (userRecord.status !== 'active' && userRecord.status !== 'anonymous') {
      return {
        success: false,
        error: '用户账号状态异常'
      }
    }

    // 使用找到的用户记录创建评论
    return await _createComment(modelId, content, userRecord)
    
  } catch (error) {
    console.error('添加评论失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

/**
 * 创建评论
 * @private
 */
async function _createComment(modelId, content, userRecord) {
  try {
    // 创建评论数据
    const commentData = {
      modelId: modelId,
      userId: userRecord._id,
      openId: userRecord.openId,
      username: userRecord.nickName || '微信用户',
      avatar: userRecord.avatarUrl || '/assets/avatars/default-avatar.jpg',
      content: content.trim(),
      createTime: new Date(),
      updateTime: new Date(),
      likes: 0,
      timestamp: new Date().toISOString(),
      userStatus: userRecord.status,
      isAnonymous: userRecord.status === 'anonymous',
      userLevel: userRecord.userLevel || '普通会员'
    }
    
    // 插入评论
    const result = await db.collection('comments').add({
      data: commentData
    })
    
    // 更新模型的评论数统计
    await _updateModelCommentCount(modelId)
    
    // 记录用户行为
    await _recordUserAction(userRecord._id, modelId, 'comment', {
      commentId: result._id,
      contentLength: content.length
    })
    
    return {
      success: true,
      data: {
        commentId: result._id,
        ...commentData
      }
    }
    
  } catch (error) {
    console.error('创建评论失败:', error)
    throw error
  }
}

// 更新模型的评论数
async function _updateModelCommentCount(modelId) {
  try {
    // 统计该模型的评论总数
    const countResult = await db.collection('comments').where({
      modelId: modelId
    }).count()
    
    const commentCount = countResult.total || 0
    
    // 更新模型记录中的评论数（这里假设有collections表）
    await db.collection('collections').where({
      _id: modelId
    }).update({
      data: {
        comments: commentCount.toString(),
        updateTime: new Date()
      }
    })
    
    console.log(`模型${modelId}的评论数已更新为${commentCount}`)
    
  } catch (error) {
    console.error('更新模型评论数失败:', error)
    // 不抛出错误，避免影响主要功能
  }
}

/**
 * 通过 openId 查找用户记录
 * @private
 */
async function _getUserByOpenId(openId) {
  try {
    // 首先通过 openId 查找
    let result = await db.collection('users')
      .where({
        openId: openId
      })
      .get()

    if (result.data && result.data.length > 0) {
      return result.data[0]
    }

    // 如果通过 openId 没找到，尝试通过访问日志查找
    result = await db.collection('user_access_logs')
      .where({
        openid: openId
      })
      .orderBy('accessTime', 'desc')
      .limit(1)
      .get()

    if (result.data && result.data.length > 0) {
      // 找到访问记录，尝试创建或查找用户记录
      console.log('通过访问日志找到用户，尝试创建用户记录')
      return await _createTempUser(openId)
    }

    return null

  } catch (error) {
    console.error('查找用户记录失败:', error)
    return null
  }
}

/**
 * 创建临时用户记录
 * @private
 */
async function _createTempUser(openId, appId = null) {
  try {
    const tempUser = {
      openId: openId,
      appId: appId || 'temp_app',
      nickName: '微信用户',
      avatarUrl: '/assets/avatars/default-avatar.jpg',
      gender: 0,
      city: '',
      province: '',
      country: '',
      language: '',
      createTime: new Date(),
      updateTime: new Date(),
      lastLoginTime: new Date(),
      loginCount: 1,
      status: 'active',
      userLevel: '普通会员',
      points: 0,
      balance: 0,
      coupons: 0,
      collectionCount: 0,
      fansCount: 0,
      followCount: 0,
      nfts: 0,
      isVip: false,
      registrationSource: 'comment_system',
      isTempUser: true
    }

    const result = await db.collection('users').add({
      data: tempUser
    })

    console.log('临时用户创建成功:', { userId: result._id, openId: openId.substring(0, 8) + '***' })

    return {
      _id: result._id,
      ...tempUser
    }

  } catch (error) {
    console.error('创建临时用户失败:', error)
    return null
  }
}

// 记录用户行为
async function _recordUserAction(userId, modelId, actionType, extraData = {}) {
  try {
    await db.collection('user_actions').add({
      data: {
        userId: userId,
        modelId: modelId,
        actionType: actionType,
        ...extraData,
        timestamp: new Date(),
        createTime: new Date()
      }
    })
    
    console.log(`用户${userId}的${actionType}行为已记录`)
    
  } catch (error) {
    console.error('记录用户行为失败:', error)
    // 不抛出错误，避免影响主要功能
  }
}