const cloudDataManager = require('../../utils/cloudDataManager')
const logger = require('../../utils/logger').createPageLogger('Feedback')

Page({
  data: {
    types: ['功能建议', '问题反馈', '其他'],
    typeIndex: 0,
    content: '',
    contact: '',
    submitting: false
  },

  onTypeChange(e) {
    this.setData({ typeIndex: Number(e.detail.value) || 0 })
  },

  onContentInput(e) {
    this.setData({ content: e.detail.value })
  },

  onContactInput(e) {
    this.setData({ contact: e.detail.value })
  },

  async submitFeedback() {
    const content = this.data.content.trim()
    if (!content) {
      wx.showToast({ title: '请填写反馈内容', icon: 'none' })
      return
    }

    if (content.length > 500) {
      wx.showToast({ title: '反馈内容不能超过500字', icon: 'none' })
      return
    }

    this.setData({ submitting: true })
    wx.showLoading({ title: '提交中...' })

    try {
      const result = await cloudDataManager.submitFeedback({
        type: this.data.types[this.data.typeIndex],
        content,
        contact: this.data.contact.trim()
      })

      if (!result || !result.success) {
        throw new Error(result && result.error ? result.error : '提交失败')
      }

      this.setData({ content: '', contact: '', typeIndex: 0 })
      wx.showToast({ title: '已提交', icon: 'success' })
    } catch (error) {
      logger.error('提交反馈失败:', error)
      wx.showToast({ title: error.message || '提交失败', icon: 'none' })
    } finally {
      wx.hideLoading()
      this.setData({ submitting: false })
    }
  },

  goBack() {
    wx.navigateBack({
      delta: 1,
      fail: () => wx.switchTab({ url: '/pages/profile/index' })
    })
  }
})
