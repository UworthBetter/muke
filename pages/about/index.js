const logger = require('../../utils/logger').createPageLogger('关于我们')

Page({
  data: {
    pageTitle: '关于我们'
  },

  onLoad() {
    logger.debug('Page loaded')
  },

  goToUserAgreement() {
    wx.navigateTo({ url: '/pages/user-agreement/index' })
  },

  goToPrivacyPolicy() {
    wx.navigateTo({ url: '/pages/privacy-policy/index' })
  }
})
