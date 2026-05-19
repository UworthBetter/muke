/**
 * 微信登录服务
 * 基于云函数的登录状态管理
 */

class LoginService {
  constructor() {
    this.userInfo = null
    this.isLoggedIn = false
  }

  /**
   * 一键微信登录 - 使用微信官方授权登录
   */
  async wechatLogin(code) {
    try {
      console.log('开始微信官方授权登录流程，code:', code ? '已获取' : '未获取')
      
      // 调用云函数进行微信授权登录
      const loginResult = await wx.cloud.callFunction({
        name: 'user-auth',
        data: {
          action: 'wechatAuthLogin',
          data: {
            code: code
          }
        }
      })

      if (loginResult.result.success) {
        this.userInfo = loginResult.result.data.userInfo
        this.isLoggedIn = true
        
        // 验证用户信息完整性
        if (!this.userInfo || !this.userInfo.openid) {
          throw new Error('用户信息不完整，登录失败')
        }
        
        // 保存登录状态标识和openid用于验证
        wx.setStorageSync('hasLoggedIn', true)
        wx.setStorageSync('userOpenid', this.userInfo.openid)
        
        console.log('微信授权登录成功，openid:', this.userInfo.openid)
        return loginResult.result
      } else {
        throw new Error(loginResult.result.error || '登录失败')
      }
      
    } catch (error) {
      console.error('微信授权登录失败:', error)
      throw error
    }
  }

  /**
   * 检查登录状态（基于openid的严格验证）
   */
  async checkLoginStatus() {
    try {
      // 检查本地登录标识和openid
      const hasLoggedIn = wx.getStorageSync('hasLoggedIn')
      const storedOpenid = wx.getStorageSync('userOpenid')
      
      if (!hasLoggedIn || !storedOpenid) {
        console.log('本地登录状态无效，需要重新登录')
        return false
      }

      // 调用云函数验证登录状态
      const result = await wx.cloud.callFunction({
        name: 'user-auth',
        data: {
          action: 'getUserInfo'
        }
      })

      if (result.result.success) {
        const userInfo = result.result.data
        
        // 严格验证：确保云函数返回的用户openid与本地存储的openid一致
        if (userInfo.openid !== storedOpenid) {
          console.error('openid验证失败，本地:', storedOpenid, '云端:', userInfo.openid)
          this.clearLoginState()
          return false
        }
        
        this.userInfo = userInfo
        this.isLoggedIn = true
        console.log('登录状态验证成功，openid:', userInfo.openid)
        return true
      } else {
        // 登录状态无效，清除本地标识
        console.log('云函数验证失败，清除登录状态')
        this.clearLoginState()
        return false
      }
    } catch (error) {
      console.error('检查登录状态失败:', error)
      // 网络错误等情况，暂时认为未登录
      return false
    }
  }

  /**
   * 获取当前用户信息（从云函数获取）
   */
  async getCurrentUser() {
    if (this.isLoggedIn && this.userInfo) {
      return this.userInfo
    }
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'user-auth',
        data: {
          action: 'getUserInfo'
        }
      })

      if (result.result.success) {
        this.userInfo = result.result.data
        this.isLoggedIn = true
        return this.userInfo
      }
      return null
    } catch (error) {
      console.error('获取用户信息失败:', error)
      return null
    }
  }

  /**
   * 清理登录状态
   */
  clearLoginState() {
    this.userInfo = null
    this.isLoggedIn = false
    
    wx.removeStorageSync('hasLoggedIn')
    wx.removeStorageSync('userOpenid')
    
    console.log('登录状态已清理')
  }

  /**
   * 退出登录
   */
  logout() {
    this.clearLoginState()
    console.log('用户已退出登录')
  }

  /**
   * 更新用户信息
   */
  async updateUserInfo(userData) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'user-auth',
        data: {
          action: 'updateUserInfo',
          data: userData
        }
      })
      
      // 更新本地用户信息
      if (result.result.success) {
        if (this.userInfo) {
          this.userInfo = { ...this.userInfo, ...userData }
        }
        return result.result
      } else {
        throw new Error(result.result.error || '更新失败')
      }
    } catch (error) {
      console.error('更新用户信息失败:', error)
      throw error
    }
  }
}

// 创建单例实例
const loginService = new LoginService()

module.exports = loginService