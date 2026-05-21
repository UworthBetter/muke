const logger = require('../../utils/logger').createPageLogger('设置')

Page({
  data: {
    pageTitle: '设置',
    cacheSize: '计算中...'
  },

  onLoad() {
    this.calcCacheSize()
  },

  calcCacheSize() {
    try {
      const res = wx.getStorageInfoSync()
      const sizeKB = res.currentSize
      this.setData({
        cacheSize: sizeKB > 1024 ? (sizeKB / 1024).toFixed(1) + 'MB' : sizeKB + 'KB'
      })
    } catch (e) {
      this.setData({ cacheSize: '0KB' })
    }
  },

  clearCache() {
    wx.showModal({
      title: '确认清除',
      content: '将清除本地缓存数据，不会影响账号信息',
      success: (res) => {
        if (res.confirm) {
          try {
            wx.clearStorageSync()
            this.setData({ cacheSize: '0KB' })
            wx.showToast({ title: '缓存已清除', icon: 'success' })
          } catch (e) {
            wx.showToast({ title: '清除失败', icon: 'none' })
          }
        }
      }
    })
  },

  goToPrivacyPolicy() {
    wx.navigateTo({ url: '/pages/privacy-policy/index' })
  },

  goToUserAgreement() {
    wx.navigateTo({ url: '/pages/user-agreement/index' })
  },

  goToAbout() {
    wx.navigateTo({ url: '/pages/about/index' })
  }
})
