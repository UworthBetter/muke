/**
 * 统一用户认证与身份管理云函数
 * 合并 getOpenId、user、user-login 三个云函数
 * 所有操作通过 cloud.getWXContext() 获取用户身份，不信任客户端传参
 */

const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command
const DEFAULT_AVATAR = 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/temp/avatar1.png'

exports.main = async (event, context) => {
  const startTime = Date.now()
  const wxContext = cloud.getWXContext()

  if (!wxContext || !wxContext.OPENID) {
    return { success: false, error: '无法获取用户身份' }
  }

  const openId = wxContext.OPENID
  const unionId = wxContext.UNIONID
  const appId = wxContext.APPID

  try {
    let result

    switch (event.action) {
      case 'login':
        result = await handleLogin(openId, unionId, appId, event.userInfo)
        break
      case 'getUserInfo':
        result = await handleGetUserInfo(openId)
        break
      case 'updateProfile':
        result = await handleUpdateProfile(openId, event.userInfo)
        break
      case 'logout':
        result = await handleLogout(openId)
        break
      case 'getUserStats':
        result = await handleGetUserStats(openId)
        break
      case 'recordAction':
        result = await handleRecordAction(openId, event.actionType, event.extraData)
        break
      case 'fixFieldInconsistency':
        result = await handleFixFields()
        break
      default:
        throw new Error(`不支持的操作: ${event.action}`)
    }

    return {
      success: true,
      data: result,
      operation: event.action,
      timestamp: new Date().toISOString(),
      duration: Date.now() - startTime
    }
  } catch (error) {
    console.error('user-auth 执行失败:', error)
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    }
  }
}

// ── 查找用户（兼容 openid / openId 两种字段名） ──────────────────────

async function findUser(openId, unionId) {
  // 优先 unionId（跨应用唯一）
  if (unionId) {
    const r = await db.collection('users').where({ unionId }).get()
    if (r.data.length > 0) return r.data[0]
  }

  // openId（驼峰，新标准）
  let r = await db.collection('users').where({ openId }).get()
  if (r.data.length > 0) return r.data[0]

  // openid（全小写，旧数据兼容）
  r = await db.collection('users').where({ openid: openId }).get()
  if (r.data.length > 0) {
    // 懒迁移：为旧记录补上 openId 字段
    const legacy = r.data[0]
    try {
      await db.collection('users').doc(legacy._id).update({
        data: { openId: openId, updateTime: db.serverDate() }
      })
      legacy.openId = openId
    } catch (e) {
      console.warn('懒迁移 openId 字段失败:', e)
    }
    return legacy
  }

  return null
}

// ── 创建新用户 ────────────────────────────────────────────────────────

async function createUser(openId, unionId, appId, userInfo) {
  const newUser = {
    openId,
    unionId: unionId || null,
    appId,
    nickName: (userInfo && userInfo.nickName) || '微信用户',
    avatarUrl: (userInfo && userInfo.avatarUrl) || DEFAULT_AVATAR,
    gender: (userInfo && userInfo.gender) || 0,
    city: (userInfo && userInfo.city) || '',
    province: (userInfo && userInfo.province) || '',
    country: (userInfo && userInfo.country) || '',
    language: (userInfo && userInfo.language) || '',
    createTime: db.serverDate(),
    updateTime: db.serverDate(),
    lastLoginTime: db.serverDate(),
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

  const result = await db.collection('users').add({ data: newUser })
  return { _id: result._id, ...newUser }
}

// ── action: login ─────────────────────────────────────────────────────

async function handleLogin(openId, unionId, appId, userInfo) {
  let user = await findUser(openId, unionId)
  let isNewUser = false

  if (!user) {
    user = await createUser(openId, unionId, appId, userInfo)
    isNewUser = true
    await recordLoginEvent(user._id, 'first_login', { source: 'registration' })
  } else {
    // 更新登录信息
    try {
      await db.collection('users').doc(user._id).update({
        data: {
          lastLoginTime: db.serverDate(),
          loginCount: _.inc(1),
          updateTime: db.serverDate()
        }
      })
    } catch (e) {
      console.warn('更新登录信息失败:', e)
    }

    // 如果有新的用户资料，更新
    if (userInfo) {
      user = await updateUserInfo(user._id, userInfo, user)
    }

    await recordLoginEvent(user._id, 'login', {})
  }

  // 记录访问日志
  await recordAccessLog(openId, appId)

  return { user, isNewUser }
}

// ── action: getUserInfo ───────────────────────────────────────────────

async function handleGetUserInfo(openId) {
  let user = await findUser(openId)

  if (!user) {
    // 不存在则自动创建
    user = await createUser(openId, null, null, null)
  }

  return user
}

// ── action: updateProfile ─────────────────────────────────────────────

async function handleUpdateProfile(openId, userInfo) {
  if (!userInfo) throw new Error('缺少用户资料')

  const user = await findUser(openId)
  if (!user) throw new Error('用户不存在')

  await updateUserInfo(user._id, userInfo, user)
  await recordLoginEvent(user._id, 'update_profile', { updatedFields: Object.keys(userInfo) })

  return { message: '资料更新成功' }
}

// ── action: logout ────────────────────────────────────────────────────

async function handleLogout(openId) {
  const user = await findUser(openId)

  if (user) {
    try {
      await db.collection('users').doc(user._id).update({
        data: {
          lastLogoutTime: db.serverDate(),
          updateTime: db.serverDate()
        }
      })
    } catch (e) {
      console.warn('更新登出时间失败:', e)
    }
    await recordLoginEvent(user._id, 'logout', {})
  }

  return { message: '登出成功' }
}

// ── action: getUserStats ──────────────────────────────────────────────

async function handleGetUserStats(openId) {
  const user = await findUser(openId)
  if (!user) throw new Error('用户不存在')

  const userId = user._id

  const [favCount, followCount, fansCount] = await Promise.all([
    db.collection('user_favorites').where({ userId }).count(),
    db.collection('user_actions').where({ userId, actionType: 'follow' }).count(),
    db.collection('user_actions').where({ targetUserId: userId, actionType: 'follow' }).count()
  ])

  return {
    collectionCount: favCount.total || 0,
    followCount: followCount.total || 0,
    fansCount: fansCount.total || 0
  }
}

// ── action: recordAction ──────────────────────────────────────────────

async function handleRecordAction(openId, actionType, extraData) {
  if (!actionType) throw new Error('缺少 actionType')

  const user = await findUser(openId)
  if (!user) return { recorded: false }

  await db.collection('user_actions').add({
    data: {
      userId: user._id,
      openId,
      actionType,
      ...(extraData || {}),
      timestamp: db.serverDate(),
      createTime: db.serverDate()
    }
  })

  return { recorded: true }
}

// ── action: fixFieldInconsistency（一次性迁移） ────────────────────────

async function handleFixFields() {
  // 1. openid → openId 字段名修正
  const legacyUsers = await db.collection('users')
    .where({ openid: _.exists(true), openId: _.exists(false) })
    .limit(100)
    .get()

  let fixedCount = 0

  for (const user of legacyUsers.data) {
    const updateData = { openId: user.openid, updateTime: db.serverDate() }

    // 2. 重置不合理的默认值
    if (user.balance === 8888.00) updateData.balance = 0
    if (user.points === 5280) updateData.points = 0
    if (user.coupons === 3 && !user._fixCouponsFlag) updateData.coupons = 0
    if (user.nfts === 28) updateData.nfts = 0
    if (user.userLevel === 'VIP会员' && user.points === 0) updateData.userLevel = '普通会员'

    try {
      await db.collection('users').doc(user._id).update({ data: updateData })
      fixedCount++
    } catch (e) {
      console.warn('修复用户失败:', user._id, e)
    }
  }

  return { fixedCount, total: legacyUsers.data.length }
}

// ── 辅助函数 ──────────────────────────────────────────────────────────

async function updateUserInfo(userId, userInfo, currentUser) {
  const profileData = {}
  const updateData = { updateTime: db.serverDate() }

  if (userInfo.nickName) profileData.nickName = userInfo.nickName
  if (userInfo.avatarUrl) profileData.avatarUrl = userInfo.avatarUrl
  if (userInfo.gender !== undefined) profileData.gender = userInfo.gender
  if (userInfo.city) profileData.city = userInfo.city
  if (userInfo.province) profileData.province = userInfo.province
  if (userInfo.country) profileData.country = userInfo.country
  if (userInfo.language) profileData.language = userInfo.language

  try {
    await db.collection('users').doc(userId).update({
      data: { ...profileData, ...updateData }
    })
  } catch (e) {
    console.warn('更新用户资料失败:', e)
  }

  return currentUser ? { ...currentUser, ...profileData } : null
}

async function recordLoginEvent(userId, eventType, eventData) {
  try {
    await db.collection('login_events').add({
      data: {
        userId,
        eventType,
        eventData: eventData || {},
        timestamp: db.serverDate(),
        createTime: db.serverDate()
      }
    })
  } catch (e) {
    console.warn('记录登录事件失败:', e)
  }
}

async function recordAccessLog(openId, appId) {
  try {
    await db.collection('user_access_logs').add({
      data: {
        openid: openId,
        appId,
        accessTime: db.serverDate(),
        eventType: 'login',
        createTime: db.serverDate()
      }
    })
  } catch (e) {
    console.warn('记录访问日志失败:', e)
  }
}
