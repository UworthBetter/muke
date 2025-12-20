// 用户登录和身份验证云函数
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
    const { action, userInfo } = event
    
    // 获取微信上下文
    const wxContext = cloud.getWXContext()
    
    if (!wxContext || !wxContext.OPENID) {
      throw new Error('无法获取微信用户标识')
    }

    const openId = wxContext.OPENID
    const unionId = wxContext.UNIONID
    const appId = wxContext.APPID

    let result = {}

    switch (action) {
      case 'login':
        result = await handleLogin(openId, unionId, appId, userInfo)
        break
      case 'updateProfile':
        result = await handleUpdateProfile(openId, userInfo)
        break
      case 'logout':
        result = await handleLogout(openId)
        break
      case 'refresh':
        result = await handleRefresh(openId, unionId, appId)
        break
      case 'recordAction':
        result = await handleRecordAction(openId, event.actionType, event.extraData)
        break
      default:
        throw new Error('不支持的操作类型')
    }

    const duration = Date.now() - startTime
    console.log(`user-login 执行成功，操作: ${action}, 耗时: ${duration}ms`)

    return {
      success: true,
      data: result,
      operation: action,
      timestamp: new Date().toISOString(),
      duration: duration,
      requestId: context.REQUEST_ID
    }

  } catch (error) {
    console.error('user-login 执行失败:', error)
    
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
      requestId: context.REQUEST_ID
    }
  }
}

/**
 * 处理用户登录
 * @private
 */
async function handleLogin(openId, unionId, appId, userInfo) {
  try {
    // 查找现有用户
    let userRecord = await findUserRecord(openId, unionId)

    if (!userRecord) {
      // 创建新用户
      userRecord = await createUserRecord(openId, unionId, appId, userInfo)
      
      // 记录首次登录
      await recordLoginEvent(userRecord._id, 'first_login', {
        source: 'registration'
      })
      
    } else {
      // 更新登录信息
      await updateLoginInfo(userRecord._id)
      
      // 如果有新的用户信息，更新用户资料
      if (userInfo) {
        await updateUserInfo(userRecord._id, userInfo)
      }
      
      // 记录登录事件
      await recordLoginEvent(userRecord._id, 'login', {
        loginCount: (userRecord.loginCount || 0) + 1
      })
    }

    return {
      user: userRecord,
      isNewUser: userRecord.loginCount === 1,
      message: userRecord.loginCount === 1 ? '注册成功' : '登录成功'
    }

  } catch (error) {
    console.error('处理登录失败:', error)
    throw error
  }
}

/**
 * 处理更新用户资料
 * @private
 */
async function handleUpdateProfile(openId, userInfo) {
  try {
    const userRecord = await findUserRecord(openId)
    
    if (!userRecord) {
      throw new Error('用户不存在')
    }

    // 更新用户资料
    await updateUserInfo(userRecord._id, userInfo)
    
    // 记录更新事件
    await recordLoginEvent(userRecord._id, 'update_profile', {
      updatedFields: Object.keys(userInfo)
    })

    return {
      user: userRecord,
      message: '资料更新成功'
    }

  } catch (error) {
    console.error('处理更新资料失败:', error)
    throw error
  }
}

/**
 * 处理用户登出
 * @private
 */
async function handleLogout(openId) {
  try {
    const userRecord = await findUserRecord(openId)
    
    if (userRecord) {
      // 记录登出事件
      await recordLoginEvent(userRecord._id, 'logout', {
        sessionDuration: Date.now() - (userRecord.lastLoginTime || Date.now())
      })
      
      // 更新最后登出时间
      await db.collection('users').where({
        _id: userRecord._id
      }).update({
        data: {
          lastLogoutTime: new Date(),
          updateTime: new Date()
        }
      })
    }

    return {
      message: '登出成功'
    }

  } catch (error) {
    console.error('处理登出失败:', error)
    throw error
  }
}

/**
 * 处理刷新用户信息
 * @private
 */
async function handleRefresh(openId, unionId, appId) {
  try {
    // 强制刷新用户信息
    let userRecord = await findUserRecord(openId, unionId)
    
    if (!userRecord) {
      throw new Error('用户不存在')
    }

    // 重新获取微信上下文（可能有更新的 unionId）
    const freshWxContext = cloud.getWXContext()
    
    // 如果 unionId 有变化，更新记录
    if (freshWxContext.UNIONID && freshWxContext.UNIONID !== unionId) {
      await db.collection('users').where({
        _id: userRecord._id
      }).update({
        data: {
          unionId: freshWxContext.UNIONID,
          updateTime: new Date()
        }
      })
      
      userRecord.unionId = freshWxContext.UNIONID
    }

    return {
      user: userRecord,
      message: '信息刷新成功'
    }

  } catch (error) {
    console.error('处理刷新信息失败:', error)
    throw error
  }
}

/**
 * 处理记录用户行为
 * @private
 */
async function handleRecordAction(openId, actionType, extraData = {}) {
  try {
    const userRecord = await findUserRecord(openId)
    
    if (!userRecord) {
      console.warn('用户不存在，无法记录行为:', openId.substring(0, 8) + '***')
      return { success: false, error: '用户不存在' }
    }

    await db.collection('user_actions').add({
      data: {
        userId: userRecord._id,
        openId: openId,
        actionType: actionType,
        ...extraData,
        timestamp: new Date(),
        createTime: new Date()
      }
    })

    console.log(`用户行为记录成功: ${actionType}`, {
      userId: userRecord._id,
      openId: openId.substring(0, 8) + '***'
    })

    return {
      success: true,
      message: '行为记录成功'
    }

  } catch (error) {
    console.error('记录用户行为失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

/**
 * 查找用户记录
 * @private
 */
async function findUserRecord(openId, unionId) {
  try {
    // 优先使用 unionId 查找
    if (unionId) {
      const result = await db.collection('users')
        .where({
          unionId: unionId
        })
        .get()
      
      if (result.data && result.data.length > 0) {
        return result.data[0]
      }
    }

    // 使用 openId 查找
    const result = await db.collection('users')
      .where({
        openId: openId
      })
      .get()
    
    if (result.data && result.data.length > 0) {
      return result.data[0]
    }

    return null

  } catch (error) {
    console.error('查找用户记录失败:', error)
    return null
  }
}

/**
 * 创建用户记录
 * @private
 */
async function createUserRecord(openId, unionId, appId, userInfo) {
  const newUser = {
    openId: openId,
    unionId: unionId || null,
    appId: appId,
    nickName: userInfo?.nickName || '微信用户',
    avatarUrl: userInfo?.avatarUrl || '/assets/avatars/default-avatar.jpg',
    gender: userInfo?.gender || 0,
    city: userInfo?.city || '',
    province: userInfo?.province || '',
    country: userInfo?.country || '',
    language: userInfo?.language || '',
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
    registrationSource: 'miniprogram'
  }

  const result = await db.collection('users').add({
    data: newUser
  })

  return {
    _id: result._id,
    ...newUser
  }
}

/**
 * 更新登录信息
 * @private
 */
async function updateLoginInfo(userId) {
  try {
    await db.collection('users').where({
      _id: userId
    }).update({
      data: {
        lastLoginTime: new Date(),
        loginCount: _.inc(1),
        updateTime: new Date()
      }
    })

  } catch (error) {
    console.warn('更新登录信息失败:', error)
  }
}

/**
 * 更新用户信息
 * @private
 */
async function updateUserInfo(userId, userInfo) {
  try {
    const updateData = {}
    
    // 只更新有值的字段
    if (userInfo.nickName) updateData.nickName = userInfo.nickName
    if (userInfo.avatarUrl) updateData.avatarUrl = userInfo.avatarUrl
    if (userInfo.gender !== undefined) updateData.gender = userInfo.gender
    if (userInfo.city) updateData.city = userInfo.city
    if (userInfo.province) updateData.province = userInfo.province
    if (userInfo.country) updateData.country = userInfo.country
    if (userInfo.language) updateData.language = userInfo.language
    
    updateData.updateTime = new Date()

    await db.collection('users').where({
      _id: userId
    }).update({
      data: updateData
    })

  } catch (error) {
    console.error('更新用户信息失败:', error)
  }
}

/**
 * 记录登录事件
 * @private
 */
async function recordLoginEvent(userId, eventType, eventData = {}) {
  try {
    await db.collection('login_events').add({
      data: {
        userId: userId,
        eventType: eventType,
        eventData: eventData,
        timestamp: new Date(),
        createTime: new Date(),
        sessionId: `session_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
      }
    })

  } catch (error) {
    console.warn('记录登录事件失败:', error)
  }
}