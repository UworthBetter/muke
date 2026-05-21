/**
 * 统一认证服务
 * 合并 userAuth、loginService、userService 三套认证服务
 * 单例模式，统一调用 user-auth 云函数
 */

const logger = require('../utils/logger').createServiceLogger('AuthService')

const CACHE_KEY = 'auth_cache'
const SESSION_KEY = 'auth_session'
const CACHE_TTL = 24 * 60 * 60 * 1000 // 24 小时
const DEFAULT_AVATAR = 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/temp/avatar1.png'

class AuthService {
  constructor() {
    this.currentUser = null
    this.loginPromise = null
  }

  // ── 核心身份 ────────────────────────────────────────────────────────

  async getCurrentUser() {
    if (this.currentUser && this._isCacheValid()) {
      return this.currentUser
    }

    // 尝试从本地存储恢复
    const cached = this._loadCache()
    if (cached && this._isUserRecord(cached)) {
      this.currentUser = cached
      return cached
    }

    // 防止并发重复调用
    if (this.loginPromise) {
      return this.loginPromise
    }

    this.loginPromise = this._performLogin()
    try {
      const user = await this.loginPromise
      return user
    } finally {
      this.loginPromise = null
    }
  }

  async getUserId() {
    const user = await this.getCurrentUser()
    return user._id
  }

  async isLoggedIn() {
    try {
      const session = this._loadSession()
      if (!session) return false

      const user = await this.getCurrentUser()
      if (!this._isUserRecord(user) || !this._isSessionUser(session, user)) {
        this._clearSession()
        return false
      }

      return true
    } catch {
      return false
    }
  }

  async isAnonymous() {
    const user = await this.getCurrentUser()
    return !this._isUserRecord(user) || user.status === 'anonymous'
  }

  // ── 登录 / 登出 ─────────────────────────────────────────────────────

  async login(userInfo = null) {
    this._clearCache()
    this._clearSession()

    try {
      const loginRes = await wx.login()
      if (!loginRes.code) throw new Error('获取微信 code 失败')

      // 如果有头像临时文件路径，先上传到云存储获取永久 URL
      if (userInfo && userInfo.avatarUrl && userInfo.avatarUrl.startsWith('wxfile://')) {
        userInfo.avatarUrl = await this._uploadAvatar(userInfo.avatarUrl)
      }

      const result = await wx.cloud.callFunction({
        name: 'user-auth',
        data: { action: 'login', userInfo }
      })

      if (!result.result || !result.result.success) {
        throw new Error((result.result && result.result.error) || '登录失败')
      }

      const user = this._normalizeUser(result.result.data.user)
      const isNewUser = result.result.data.isNewUser

      this._saveCache(user)
      this._saveSession(user)

      logger.info('登录成功', { userId: user._id, isNewUser })
      return { userInfo: user, isNewUser }
    } catch (error) {
      logger.error('登录失败:', error)
      throw error
    }
  }

  async logout() {
    try {
      await wx.cloud.callFunction({
        name: 'user-auth',
        data: { action: 'logout' }
      })
    } catch (e) {
      logger.warn('云端登出失败:', e)
    }

    this._clearCache()
    this._clearSession()
    logger.info('已登出')
    return { message: '登出成功' }
  }

  // ── 用户 CRUD ────────────────────────────────────────────────────────

  async updateProfile(data) {
    const result = await wx.cloud.callFunction({
      name: 'user-auth',
      data: { action: 'updateProfile', userInfo: data }
    })

    if (!result.result || !result.result.success) {
      throw new Error((result.result && result.result.error) || '更新失败')
    }

    await this.refreshUser()
    return result.result
  }

  async refreshUser() {
    this._clearCache()
    this.currentUser = null
    return await this.getCurrentUser()
  }

  // ── 统计 ─────────────────────────────────────────────────────────────

  async getUserStats() {
    try {
      const user = await this.getCurrentUser()

      // 匿名用户直接返回零值
      if (!this._isUserRecord(user)) {
        return { collectionCount: 0, followCount: 0, fansCount: 0 }
      }

      const result = await wx.cloud.callFunction({
        name: 'user-auth',
        data: { action: 'getUserStats' }
      })

      if (result.result && result.result.success) {
        return result.result.data
      }

      return { collectionCount: 0, followCount: 0, fansCount: 0 }
    } catch (error) {
      logger.error('获取用户统计失败:', error)
      return { collectionCount: 0, followCount: 0, fansCount: 0 }
    }
  }

  // ── 权限 ─────────────────────────────────────────────────────────────

  async checkPermission(permission) {
    const user = await this.getCurrentUser()

    switch (permission) {
      case 'comment':
        return this._isUserRecord(user)
      case 'like':
        return this._isUserRecord(user)
      case 'edit_profile':
        return await this.isLoggedIn() && user.status !== 'anonymous'
      case 'view_sensitive':
        return await this.isLoggedIn() && user.status === 'active'
      default:
        return false
    }
  }

  // ── 评论 & 点赞（委托给独立云函数） ───────────────────────────────────

  async submitComment(modelId, content) {
    await this.getCurrentUser()

    const result = await wx.cloud.callFunction({
      name: 'unified-api',
      data: {
        action: 'addComment',
        service: 'community',
        data: { modelId, content }
      }
    })

    if (!result.result || !result.result.success) {
      throw new Error((result.result && result.result.error) || '评论失败')
    }

    this._recordAction('submit_comment', { modelId })
    return result.result
  }

  async getComments(modelId, page = 1, pageSize = 10, sort = 'latest') {
    const result = await wx.cloud.callFunction({
      name: 'unified-api',
      data: {
        action: 'getComments',
        service: 'community',
        data: { modelId, page, pageSize, sort }
      }
    })

    if (!result.result || !result.result.success) {
      throw new Error((result.result && result.result.error) || '获取评论失败')
    }

    return result.result.data
  }

  async toggleLike(commentId, itemType = 'comment') {
    const user = await this.getCurrentUser()

    const result = await wx.cloud.callFunction({
      name: 'unified-api',
      data: {
        action: 'toggleLike',
        service: 'community',
        data: { itemId: commentId, itemType }
      }
    })

    if (!result.result || !result.result.success) {
      throw new Error((result.result && result.result.error) || '点赞失败')
    }

    this._recordAction('toggle_like', { commentId })
    return result.result
  }

  async submitReply(commentId, content) {
    const user = await this.getCurrentUser()

    const result = await wx.cloud.callFunction({
      name: 'unified-api',
      data: {
        action: 'addReply',
        service: 'community',
        data: { commentId, content }
      }
    })

    if (!result.result || !result.result.success) {
      throw new Error((result.result && result.result.error) || '回复失败')
    }

    this._recordAction('submit_reply', { commentId })
    return result.result
  }

  // ── 内部方法 ─────────────────────────────────────────────────────────

  async _performLogin() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'user-auth',
        data: { action: 'getUserInfo' }
      })

      if (result.result && result.result.success && result.result.data) {
        const user = this._normalizeUser(result.result.data.user || result.result.data)
        this._saveCache(user)
        return user
      }

      throw new Error('登录返回异常')
    } catch (error) {
      logger.error('自动登录失败，返回匿名用户:', error)
      return this._createAnonymousUser()
    }
  }

  _recordAction(actionType, extraData) {
    wx.cloud.callFunction({
      name: 'user-auth',
      data: { action: 'recordAction', actionType, extraData }
    }).catch(() => {})
  }

  _isUserRecord(user) {
    return user && user._id && this._getUserOpenId(user) && !user.isAnonymous
  }

  _createAnonymousUser() {
    const ts = Date.now()
    const rnd = Math.random().toString(36).substring(2, 10)
    return {
      _id: `anon_${ts}_${rnd}`,
      openId: `anon_${ts}_${rnd}`,
      nickName: '匿名用户',
      avatarUrl: DEFAULT_AVATAR,
      gender: 0,
      status: 'anonymous',
      userLevel: '访客',
      points: 0,
      balance: 0,
      coupons: 0,
      collectionCount: 0,
      fansCount: 0,
      followCount: 0,
      nfts: 0,
      isVip: false,
      isAnonymous: true
    }
  }

  // ── 缓存 ─────────────────────────────────────────────────────────────

  _saveCache(user) {
    const normalizedUser = this._normalizeUser(user)
    this.currentUser = normalizedUser
    try {
      wx.setStorageSync(CACHE_KEY, { ...normalizedUser, _cacheTime: Date.now() })
    } catch (e) {
      logger.warn('写入缓存失败:', e)
    }
  }

  _loadCache() {
    try {
      const data = wx.getStorageSync(CACHE_KEY)
      if (data && data._cacheTime) {
        if (Date.now() - data._cacheTime < CACHE_TTL) {
          return data
        }
      }
    } catch (e) {
      logger.warn('读取缓存失败:', e)
    }
    return null
  }

  _isCacheValid() {
    if (!this.currentUser) return false
    try {
      const cached = wx.getStorageSync(CACHE_KEY)
      return cached && cached._cacheTime && (Date.now() - cached._cacheTime < CACHE_TTL)
    } catch {
      return false
    }
  }

  _clearCache() {
    this.currentUser = null
    this.loginPromise = null
    try {
      wx.removeStorageSync(CACHE_KEY)
      wx.removeStorageSync('userInfo')
    } catch (e) {
      logger.warn('清除缓存失败:', e)
    }
  }

  _saveSession(user) {
    const session = {
      userId: user._id,
      openId: this._getUserOpenId(user),
      loginAt: Date.now()
    }

    try {
      wx.setStorageSync(SESSION_KEY, session)
      // 兼容旧登录服务使用的 storage keys
      wx.setStorageSync('hasLoggedIn', true)
      wx.setStorageSync('userOpenid', session.openId)
    } catch (e) {
      logger.warn('写入登录会话失败:', e)
    }
  }

  _loadSession() {
    try {
      const session = wx.getStorageSync(SESSION_KEY)
      if (session && session.userId && session.openId) {
        return session
      }

      const legacyOpenId = wx.getStorageSync('userOpenid')
      if (wx.getStorageSync('hasLoggedIn') && legacyOpenId) {
        return { openId: legacyOpenId, legacy: true }
      }
    } catch (e) {
      logger.warn('读取登录会话失败:', e)
    }

    return null
  }

  _clearSession() {
    try {
      wx.removeStorageSync(SESSION_KEY)
      // 清除旧服务使用的 storage keys
      wx.removeStorageSync('hasLoggedIn')
      wx.removeStorageSync('userOpenid')
    } catch (e) {
      logger.warn('清除登录会话失败:', e)
    }
  }

  _isSessionUser(session, user) {
    const openId = this._getUserOpenId(user)
    if (session.openId && session.openId !== openId) return false
    if (session.userId && session.userId !== user._id) return false
    return true
  }

  _getUserOpenId(user) {
    return user && (user.openId || user.openid)
  }

  async _uploadAvatar(tempFilePath) {
    try {
      const ext = tempFilePath.split('.').pop() || 'png'
      const cloudPath = `avatars/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`
      const uploadRes = await wx.cloud.uploadFile({
        cloudPath,
        filePath: tempFilePath
      })
      logger.info('头像上传成功:', uploadRes.fileID)
      return uploadRes.fileID
    } catch (error) {
      logger.warn('头像上传失败，使用临时路径:', error)
      return tempFilePath
    }
  }

  _normalizeUser(user) {
    if (!user) return user

    const openId = this._getUserOpenId(user)
    const avatarUrl = user.avatarUrl &&
      !user.avatarUrl.includes('cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/avatars/default-avatar.jpg') &&
      !user.avatarUrl.includes('cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/avatars/guest-avatar.png')
      ? user.avatarUrl
      : DEFAULT_AVATAR

    return {
      ...user,
      openId,
      avatarUrl,
      nickName: user.nickName || '微信用户'
    }
  }
}

module.exports = new AuthService()
