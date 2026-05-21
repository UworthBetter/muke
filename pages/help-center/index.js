const logger = require('../../utils/logger').createPageLogger('帮助中心')

Page({
  data: {
    pageTitle: '帮助中心',
    faqs: [
      {
        q: '什么是数字藏品？',
        a: '数字藏品是传统文化艺术的数字化呈现形式。我们通过3D建模技术，将年画、雕塑等传统艺术作品转化为可在手机端交互式查看的数字版本，让您随时随地欣赏传统艺术的魅力。',
        expanded: false
      },
      {
        q: '如何查看3D模型？',
        a: '在藏品详情页点击"查看3D模型"按钮即可进入3D展示页面。您可以通过单指拖动旋转模型、双指缩放来全方位欣赏藏品细节。建议在WiFi环境下加载以获得最佳体验。',
        expanded: false
      },
      {
        q: '如何收藏藏品？',
        a: '在藏品详情页点击底部"收藏"按钮即可收藏。收藏的藏品可以在"我的"→"我的收藏"中查看。再次点击可取消收藏。',
        expanded: false
      },
      {
        q: '如何发布社区帖子？',
        a: '进入"社区"页面，点击右下角的"+"发布按钮。填写标题和内容，可选择添加图片、分类和标签，然后点击发布。发布的内容将在社区中展示，其他用户可以浏览、点赞和评论。',
        expanded: false
      },
      {
        q: '如何联系客服？',
        a: '您可以通过以下方式联系我们：发送邮件至 nianhua-art@example.com，或在"设置"→"意见反馈"中提交您的问题，我们会尽快回复。',
        expanded: false
      }
    ]
  },

  toggleFaq(e) {
    const idx = e.currentTarget.dataset.index
    const key = `faqs[${idx}].expanded`
    this.setData({ [key]: !this.data.faqs[idx].expanded })
  },

  contactService() {
    wx.setClipboardData({
      data: 'nianhua-art@example.com',
      success: () => {
        wx.showToast({ title: '邮箱已复制', icon: 'success' })
      }
    })
  }
})
