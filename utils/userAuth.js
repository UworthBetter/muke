/**
 * 用户认证和身份管理系统
 * 解决多用户共享同一账号的问题，确保每个微信用户拥有唯一身份
 */

const logger = require('./logger').createPageLogger('UserAuth')

// 初始化云开发
if (typeof wx !== 'undefined') {
  // 小程序端使用 wx.cloud
  const cloud = wx.cloud
  cloud.init({
    env: cloud.DYNAMIC_CURRENT_ENV
  })
}

class UserAuthManager {
  constructor() {
    this.db = null
    this.currentUser = null
    this.loginPromise = null
    this.initCloudDatabase()
  }

  /**
   * 初始化云数据库
   */
  initCloudDatabase() {
    if (typeof wx !== 'undefined') {
      this.db = wx.cloud.database()
    }
  }

  /**
   * 获取当前用户的唯一标识
   * @returns {Promise<Object>} 用户信息对象
   */
  async getCurrentUser() {
    // 如果已经登录且有效，直接返回
    if (this.currentUser && this._isUserValid(this.currentUser)) {
      return this.currentUser
    }

    // 如果正在登录中，等待登录完成
    if (this.loginPromise) {
      return await this.loginPromise
    }

    // 开始登录流程
    this.loginPromise = this._performLogin()
    const user = await this.loginPromise
    this.loginPromise = null
    
    return user
  }

  /**
   * 执行完整的登录流程
   * @private
   */
  async _performLogin() {
    try {
      logger.debug('开始用户登录流程...')

      // 第一步：获取微信用户唯一标识
      const wxContext = await this._getWxContext()
      
      if (!wxContext || !wxContext.OPENID) {
        throw new Error('无法获取微信用户标识')
      }

      const openId = wxContext.OPENID
      const unionId = wxContext.UNIONID
      const appId = wxContext.APPID

      logger.debug('获取到微信用户信息:', { 
        openId: openId.substring(0, 8) + '***',
        hasUnionId: !!unionId,
        appId: appId
      })

      // 第二步：查询或创建用户记录
      let userRecord = await this._findOrCreateUser(openId, unionId, appId)

      // 第三步：更新登录信息
      await this._updateLoginInfo(userRecord._id)

      // 第四步：获取用户头像昵称（如果需要）
      const userInfo = await this._enrichUserInfo(userRecord)

      // 缓存用户信息
      this._cacheUser(userInfo)

      logger.info('用户登录成功:', {
        userId: userInfo._id,
        openId: openId.substring(0, 8) + '***',
        loginTime: new Date().toISOString()
      })

      return userInfo

    } catch (error) {
      logger.error('用户登录失败:', error)
      
      // 降级处理：返回匿名用户
      const anonymousUser = this._createAnonymousUser()
      this._cacheUser(anonymousUser)
      
      return anonymousUser
    }
  }

  /**
   * 获取微信上下文
   * @private
   */
  async _getWxContext() {
    try {
      // 方法1：通过 user-auth 云函数获取用户信息
      const result = await wx.cloud.callFunction({
        name: 'user-auth',
        data: {
          action: 'getUserInfo'
        }
      })

      if (result.result && result.result.success && result.result.data) {
        const user = result.result.data.user || result.result.data
        return {
          OPENID: user.openId || user.openid,
          UNIONID: user.unionId,
          APPID: user.appId,
          ENV: cloud.DYNAMIC_CURRENT_ENV
        }
      }

      // 方法2：通过 login 接口获取
      const loginResult = await wx.cloud.callFunction({
        name: 'user-auth',
        data: {
          action: 'login'
        }
      })
      
      if (loginResult.result && loginResult.result.success && loginResult.result.data) {
        const user = loginResult.result.data.user
        return {
          OPENID: user.openId,
          UNIONID: user.unionId,
          APPID: user.appId,
          ENV: cloud.DYNAMIC_CURRENT_ENV
        }
      }

      // 方法3：直接获取（仅在开发环境或作为最后的尝试）
      try {
        const directContext = wx.cloud.getWXContext()
        if (directContext && directContext.OPENID) {
          return directContext
        }
      } catch (directError) {
        logger.warn('直接获取微信上下文失败:', directError)
      }

      throw new Error('无法获取微信用户上下文')

    } catch (error) {
      logger.error('获取微信上下文失败:', error)
      throw error
    }
  }

  /**
   * 查找或创建用户记录
   * @private
   */
  async _findOrCreateUser(openId, unionId, appId) {
    try {
      // 优先使用 unionId 查找（跨应用唯一）
      let userRecord = null
      
      if (unionId) {
        const result = await this.db.collection('users')
          .where({
            unionId: unionId
          })
          .get()
        
        if (result.data && result.data.length > 0) {
          userRecord = result.data[0]
          logger.debug('通过 unionId 找到用户记录')
        }
      }

      // 如果没有找到，使用 openId 查找
      if (!userRecord) {
        const result = await this.db.collection('users')
          .where({
            openId: openId
          })
          .get()
        
        if (result.data && result.data.length > 0) {
          userRecord = result.data[0]
          logger.debug('通过 openId 找到用户记录')
        }
      }

      // 如果都没有找到，创建新用户
      if (!userRecord) {
        userRecord = await this._createNewUser(openId, unionId, appId)
        logger.debug('创建新用户记录')
      }

      return userRecord

    } catch (error) {
      logger.error('查找或创建用户记录失败:', error)
      throw error
    }
  }

  /**
   * 创建新用户记录
   * @private
   */
  async _createNewUser(openId, unionId, appId) {
    const newUser = {
      openId: openId,
      unionId: unionId || null,
      appId: appId,
      nickName: '微信用户',
      avatarUrl: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/avatars/default-avatar.jpg',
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
      isVip: false
    }

    try {
      const result = await this.db.collection('users').add({
        data: newUser
      })

      return {
        _id: result._id,
        ...newUser
      }

    } catch (error) {
      logger.error('创建用户记录失败:', error)
      throw error
    }
  }

  /**
   * 更新用户登录信息
   * @private
   */
  async _updateLoginInfo(userId) {
    try {
      await this.db.collection('users').where({
        _id: userId
      }).update({
        data: {
          lastLoginTime: new Date(),
          loginCount: this.db.command.inc(1),
          updateTime: new Date()
        }
      })

    } catch (error) {
      logger.warn('更新登录信息失败:', error)
      // 不抛出错误，不影响主要流程
    }
  }

  /**
   * 丰富用户信息（获取头像昵称）
   * @private
   */
  async _enrichUserInfo(userRecord) {
    // 如果用户已经有完整信息，直接返回
    if (userRecord.nickName && userRecord.nickName !== '微信用户' && 
        userRecord.avatarUrl && userRecord.avatarUrl !== 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/avatars/default-avatar.jpg') {
      return userRecord
    }

    try {
      // 尝试获取用户授权信息
      const userInfo = await this._requestUserProfile()
      
      if (userInfo) {
        // 更新用户信息
        await this.db.collection('users').where({
          _id: userRecord._id
        }).update({
          data: {
            nickName: userInfo.nickName || userRecord.nickName,
            avatarUrl: userInfo.avatarUrl || userRecord.avatarUrl,
            gender: userInfo.gender || userRecord.gender,
            city: userInfo.city || userRecord.city,
            province: userInfo.province || userRecord.province,
            country: userInfo.country || userRecord.country,
            language: userInfo.language || userRecord.language,
            updateTime: new Date()
          }
        })

        // 返回更新后的信息
        return {
          ...userRecord,
          nickName: userInfo.nickName || userRecord.nickName,
          avatarUrl: userInfo.avatarUrl || userRecord.avatarUrl,
          gender: userInfo.gender || userRecord.gender,
          city: userInfo.city || userRecord.city,
          province: userInfo.province || userRecord.province,
          country: userInfo.country || userRecord.country,
          language: userInfo.language || userRecord.language
        }
      }

    } catch (error) {
      logger.warn('获取用户资料失败，使用默认信息:', error)
    }

    return userRecord
  }

  /**
   * 请求用户资料授权
   * @private
   */
  async _requestUserProfile() {
    return new Promise((resolve) => {
      wx.getUserProfile({
        desc: '用于完善用户资料和提供个性化服务',
        success: (res) => {
          resolve(res.userInfo)
        },
        fail: (error) => {
          logger.debug('用户拒绝授权资料:', error)
          resolve(null)
        }
      })
    })
  }

  /**
   * 缓存用户信息
   * @private
   */
  _cacheUser(user) {
    this.currentUser = user
    
    // 同时缓存到本地存储
    try {
      wx.setStorageSync('userInfo', {
        ...user,
        cacheTime: Date.now()
      })
    } catch (error) {
      logger.warn('缓存用户信息失败:', error)
    }
  }

  /**
   * 检查用户信息是否有效
   * @private
   */
  _isUserValid(user) {
    if (!user || !user._id || !user.openId) {
      return false
    }

    // 检查缓存时间（24小时有效）
    const cacheInfo = wx.getStorageSync('userInfo')
    if (cacheInfo && cacheInfo.cacheTime) {
      const cacheAge = Date.now() - cacheInfo.cacheTime
      const maxAge = 24 * 60 * 60 * 1000 // 24小时
      
      if (cacheAge > maxAge) {
        logger.debug('用户缓存已过期')
        return false
      }
    }

    return true
  }

  /**
   * 创建匿名用户（降级方案）
   * @private
   */
  _createAnonymousUser() {
    const timestamp = Date.now()
    const randomId = Math.random().toString(36).substring(2, 15)
    
    return {
      _id: `anonymous_${timestamp}_${randomId}`,
      openId: `anonymous_${timestamp}_${randomId}`,
      unionId: null,
      appId: 'anonymous',
      nickName: '匿名用户',
      avatarUrl: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/avatars/anonymous-avatar.jpg',
      gender: 0,
      city: '',
      province: '',
      country: '',
      language: '',
      createTime: new Date(),
      updateTime: new Date(),
      lastLoginTime: new Date(),
      loginCount: 1,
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

  /**
   * 清除用户缓存（登出）
   */
  clearUserCache() {
    this.currentUser = null
    this.loginPromise = null
    
    try {
      wx.removeStorageSync('userInfo')
      logger.debug('用户缓存已清除')
    } catch (error) {
      logger.warn('清除用户缓存失败:', error)
    }
  }

  /**
   * 获取用户ID（用于讨论区）
   * @returns {Promise<String>} 用户唯一ID
   */
  async getUserId() {
    const user = await this.getCurrentUser()
    return user._id
  }

  /**
   * 获取用户昵称（用于显示）
   * @returns {Promise<String>} 用户昵称
   */
  async getUserNickname() {
    const user = await this.getCurrentUser()
    return user.nickName
  }

  /**
   * 获取用户头像（用于显示）
   * @returns {Promise<String>} 用户头像URL
   */
  async getUserAvatar() {
    const user = await this.getCurrentUser()
    return user.avatarUrl
  }

  /**
   * 检查用户是否为匿名用户
   * @returns {Promise<Boolean>} 是否为匿名用户
   */
  async isAnonymousUser() {
    const user = await this.getCurrentUser()
    return user.isAnonymous || user.status === 'anonymous'
  }

  /**
   * 强制刷新用户信息
   */
  async refreshUserInfo() {
    this.clearUserCache()
    return await this.getCurrentUser()
  }
}

// 创建单例实例
const userAuthManager = new UserAuthManager()

module.exports = userAuthManager