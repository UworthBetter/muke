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
    const { commentId, modelId, content } = event
    
    // 验证必要参数
    if (!commentId || !modelId || !content) {
      return {
        success: false,
        error: '参数不完整：缺少 commentId、modelId 或 content'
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
      return {
        success: false,
        error: '用户不存在或身份信息无效'
      }
    }

    // 验证用户状态
    if (userRecord.status !== 'active' && userRecord.status !== 'anonymous') {
      return {
        success: false,
        error: '用户账号状态异常'
      }
    }

    // 验证评论是否存在
    const commentExists = await _checkCommentExists(commentId, userRecord._id)
    if (!commentExists) {
      return {
        success: false,
        error: '评论不存在或无权限回复'
      }
    }

    // 创建回复数据
    const replyData = {
      commentId: commentId,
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
      isAnonymous: userRecord.status === 'anonymous'
    }
    
    // 插入回复
    const result = await db.collection('replies').add({
      data: replyData
    })
    
    // 记录用户行为
    await _recordUserAction(userId, modelId, 'reply')
    
    return {
      success: true,
      data: {
        replyId: result._id,
        ...replyData
      }
    }
    
  } catch (error) {
    console.error('添加回复失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

// 记录用户行为
async function _recordUserAction(userId, modelId, actionType) {
  try {
    await db.collection('user_actions').add({
      data: {
        userId: userId,
        modelId: modelId,
        actionType: actionType,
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