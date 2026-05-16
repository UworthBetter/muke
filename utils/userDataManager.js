/**
 * 用户数据管理器
 * 委托给 authService，保持向后兼容的接口
 */

const authService = require('../services/authService')

class UserDataManager {
  constructor() {
    this.userInfo = null
    this.userStats = null
    this.userAssets = null
  }

  async loadUserData() {
    try {
      await this.loadUserInfo()
      await this.loadUserStats()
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

  async loadUserInfo() {
    this.userInfo = await authService.getCurrentUser()
    return this.userInfo
  }

  async loadUserStats() {
    this.userStats = await authService.getUserStats()
    return this.userStats
  }

  async loadUserAssets() {
    const user = await authService.getCurrentUser()
    this.userAssets = {
      balance: user.balance || 0,
      points: user.points || 0,
      coupons: user.coupons || 0,
      nfts: user.nfts || 0
    }
    return this.userAssets
  }

  async updateUserAssets(assetData) {
    await authService.updateProfile(assetData)
    this.userAssets = { ...this.userAssets, ...assetData }
    if (this.userInfo) {
      this.userInfo = { ...this.userInfo, ...assetData }
    }
  }

  async updateUserStats(statsData) {
    await authService.updateProfile(statsData)
    this.userStats = { ...this.userStats, ...statsData }
    if (this.userInfo) {
      this.userInfo = { ...this.userInfo, ...statsData }
    }
  }

  getPageData() {
    return {
      userInfo: this.userInfo,
      userId: this.userInfo ? this.userInfo._id : '',
      userLevel: (this.userInfo && this.userInfo.userLevel) || '普通会员',
      collectionCount: (this.userStats && this.userStats.collectionCount) || 0,
      followCount: (this.userStats && this.userStats.followCount) || 0,
      fansCount: (this.userStats && this.userStats.fansCount) || 0,
      balance: (this.userAssets && this.userAssets.balance) || 0,
      points: (this.userAssets && this.userAssets.points) || 0,
      coupons: (this.userAssets && this.userAssets.coupons) || 0,
      nfts: (this.userAssets && this.userAssets.nfts) || 0
    }
  }

  clearUserData() {
    this.userInfo = null
    this.userStats = null
    this.userAssets = null
  }
}

const userDataManager = new UserDataManager()

module.exports = userDataManager
