/**
 * 用户数据管理器
 * 统一管理用户信息、资产数据和统计信息
 */

class UserDataManager {
  constructor() {
    this.userInfo = null
    this.userStats = null
    this.userAssets = null
  }

  /**
   * 从云服务加载完整的用户数据
   */
  async loadUserData() {
    try {
      // 加载用户基本信息
      await this.loadUserInfo()
      
      // 加载用户统计数据
      await this.loadUserStats()
      
      // 加载用户资产信息
      await this.loadUserAssets()
      
      return {
        userInfo: this.userInfo,
        userStats: this.userStats,
        userAssets: this.userAssets
      }
    } catch (error) {
      console.error('加载用户数据失败:', error)
      throw error
    }
  }

  /**
   * 加载用户基本信息
   */
  async loadUserInfo() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'user',
        data: {
          action: 'getUserInfo'
        }
      })

      if (result.result.success) {
        this.userInfo = result.result.data
        return this.userInfo
      } else {
        throw new Error(result.result.error || '获取用户信息失败')
      }
    } catch (error) {
      console.error('加载用户信息失败:', error)
      throw error
    }
  }

  /**
   * 加载用户统计数据
   */
  async loadUserStats() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'user',
        data: {
          action: 'getUserStats'
        }
      })

      if (result.result.success) {
        this.userStats = result.result.data
        return this.userStats
      } else {
        // 如果云函数失败，返回默认统计数据
        this.userStats = {
          collectionCount: 0,
          followCount: 0,
          fansCount: 0
        }
        return this.userStats
      }
    } catch (error) {
      console.error('加载用户统计数据失败:', error)
      // 出错时返回默认值
      this.userStats = {
        collectionCount: 0,
        followCount: 0,
        fansCount: 0
      }
      return this.userStats
    }
  }

  /**
   * 加载用户资产信息
   */
  async loadUserAssets() {
    try {
      // 从云服务获取最新的用户资产信息
      if (this.userInfo && this.userInfo._id) {
        // 重新从数据库获取最新的用户信息，确保数据是最新的
        const result = await wx.cloud.callFunction({
          name: 'user',
          data: {
            action: 'getUserInfo'
          }
        })

        if (result.result.success) {
          const latestUserInfo = result.result.data
          this.userAssets = {
            balance: latestUserInfo.balance || 8888.00,
            points: latestUserInfo.points || 5280,
            coupons: latestUserInfo.coupons || 3,
            nfts: latestUserInfo.nfts || 28
          }
          return this.userAssets
        } else {
          throw new Error('获取用户资产信息失败')
        }
      } else {
        // 如果没有用户信息，返回默认资产
        this.userAssets = {
          balance: 8888.00,
          points: 5280,
          coupons: 3,
          nfts: 28
        }
        return this.userAssets
      }
    } catch (error) {
      console.error('加载用户资产信息失败:', error)
      // 出错时尝试从本地用户信息获取
      if (this.userInfo) {
        this.userAssets = {
          balance: this.userInfo.balance || 8888.00,
          points: this.userInfo.points || 5280,
          coupons: this.userInfo.coupons || 3,
          nfts: this.userInfo.nfts || 28
        }
      } else {
        this.userAssets = {
          balance: 8888.00,
          points: 5280,
          coupons: 3,
          nfts: 28
        }
      }
      return this.userAssets
    }
  }

  /**
   * 更新用户资产信息
   */
  async updateUserAssets(assetData) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'user',
        data: {
          action: 'updateUserAssets',
          data: assetData
        }
      })

      if (result.result.success) {
        // 更新本地缓存
        this.userAssets = { ...this.userAssets, ...assetData }
        if (this.userInfo) {
          this.userInfo = { ...this.userInfo, ...assetData }
        }
        return result.result
      } else {
        throw new Error(result.result.error || '更新用户资产失败')
      }
    } catch (error) {
      console.error('更新用户资产失败:', error)
      throw error
    }
  }

  /**
   * 更新用户统计数据
   */
  async updateUserStats(statsData) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'user',
        data: {
          action: 'updateUserStats',
          data: statsData
        }
      })

      if (result.result.success) {
        // 更新本地缓存
        this.userStats = { ...this.userStats, ...statsData }
        if (this.userInfo) {
          this.userInfo = { ...this.userInfo, ...statsData }
        }
        return result.result
      } else {
        throw new Error(result.result.error || '更新用户统计数据失败')
      }
    } catch (error) {
      console.error('更新用户统计数据失败:', error)
      throw error
    }
  }

  /**
   * 获取页面所需的所有数据
   */
  getPageData() {
    return {
      // 用户基本信息
      userInfo: this.userInfo,
      userId: this.generateUserId(),
      userLevel: this.userInfo?.userLevel || 'VIP会员',
      
      // 统计数据
      collectionCount: this.userStats?.collectionCount || 0,
      followCount: this.userStats?.followCount || 0,
      fansCount: this.userStats?.fansCount || 0,
      
      // 资产信息
      balance: this.userAssets?.balance || 8888.00,
      points: this.userAssets?.points || 5280,
      coupons: this.userAssets?.coupons || 3,
      nfts: this.userAssets?.nfts || 28
    }
  }

  /**
   * 生成用户ID
   */
  generateUserId() {
    if (this.userInfo && this.userInfo.nickName) {
      let hash = 0
      for (let i = 0; i < this.userInfo.nickName.length; i++) {
        hash = ((hash << 5) - hash) + this.userInfo.nickName.charCodeAt(i)
        hash = hash & hash // 转换为32位整数
      }
      return Math.abs(hash).toString().substring(0, 8)
    }
    return '88888888'
  }

  /**
   * 清空用户数据
   */
  clearUserData() {
    this.userInfo = null
    this.userStats = null
    this.userAssets = null
  }
}

// 创建单例实例
const userDataManager = new UserDataManager()

module.exports = userDataManager