const authService = require('../../services/authService')
const cloudResources = require('../../config/cloudResources')

Page({
  data: {
    title: '',
    content: '',
    images: [],        // 已选择的图片临时路径
    uploadedUrls: [],  // 上传后的云存储fileID
    tagInput: '',
    tags: [],
    category: 'general',
    categories: [
      { value: 'culture', label: '非遗传承' },
      { value: 'festival', label: '节庆体验' },
      { value: 'ars', label: 'AR/VR互动' },
      { value: 'tutorial', label: '数字教学' },
      { value: 'discussion', label: '传承讨论' },
      { value: 'general', label: '综合分享' }
    ],
    submitting: false,
    userInfo: null,
    maxImages: 9
  },

  onLoad() {
    this.loadUserInfo()
  },

  async loadUserInfo() {
    try {
      const isLoggedIn = await authService.isLoggedIn()
      if (!isLoggedIn) {
        wx.showModal({
          title: '提示',
          content: '请先登录后再发布内容',
          confirmText: '去登录',
          success: (res) => {
            if (res.confirm) {
              wx.switchTab({ url: '/pages/profile/index' })
            } else {
              wx.navigateBack()
            }
          }
        })
        return
      }
      const userInfo = await authService.getCurrentUser()
      this.setData({ userInfo })
    } catch (e) {
      console.error('获取用户信息失败:', e)
    }
  },

  onTitleInput(e) {
    this.setData({ title: e.detail.value })
  },

  onContentInput(e) {
    this.setData({ content: e.detail.value })
  },

  onTagInput(e) {
    this.setData({ tagInput: e.detail.value })
  },

  onTagConfirm() {
    const tag = this.data.tagInput.trim()
    if (!tag) return
    if (this.data.tags.length >= 5) {
      wx.showToast({ title: '最多添加5个标签', icon: 'none' })
      return
    }
    if (this.data.tags.includes(tag)) {
      wx.showToast({ title: '标签已存在', icon: 'none' })
      return
    }
    this.setData({
      tags: [...this.data.tags, tag],
      tagInput: ''
    })
  },

  removeTag(e) {
    const idx = e.currentTarget.dataset.index
    const tags = this.data.tags.filter((_, i) => i !== idx)
    this.setData({ tags })
  },

  chooseCategory(e) {
    this.setData({ category: e.currentTarget.dataset.value })
  },

  chooseImage() {
    const remaining = this.data.maxImages - this.data.images.length
    if (remaining <= 0) {
      wx.showToast({ title: `最多上传${this.data.maxImages}张图片`, icon: 'none' })
      return
    }

    wx.chooseMedia({
      count: remaining,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: (res) => {
        const newImages = res.tempFiles.map(f => f.tempFilePath)
        this.setData({
          images: [...this.data.images, ...newImages]
        })
      }
    })
  },

  removeImage(e) {
    const idx = e.currentTarget.dataset.index
    const images = this.data.images.filter((_, i) => i !== idx)
    this.setData({ images })
  },

  previewImage(e) {
    const current = e.currentTarget.dataset.src
    wx.previewImage({
      current,
      urls: this.data.images
    })
  },

  async uploadImages() {
    const { images } = this.data
    if (images.length === 0) return []

    const uploaded = []
    for (let i = 0; i < images.length; i++) {
      const filePath = images[i]
      const ext = filePath.split('.').pop() || 'jpg'
      const cloudPath = `community/${Date.now()}_${i}_${Math.random().toString(36).slice(2, 8)}.${ext}`

      try {
        const res = await wx.cloud.uploadFile({
          cloudPath,
          filePath
        })
        uploaded.push(res.fileID)
      } catch (err) {
        console.error('图片上传失败:', err)
      }
    }
    return uploaded
  },

  async submitPost() {
    const { title, content, images, tags, category, userInfo, submitting } = this.data

    if (submitting) return

    if (!title.trim()) {
      wx.showToast({ title: '请输入标题', icon: 'none' })
      return
    }
    if (!content.trim()) {
      wx.showToast({ title: '请输入内容', icon: 'none' })
      return
    }
    if (!userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }

    this.setData({ submitting: true })
    wx.showLoading({ title: '发布中...', mask: true })

    try {
      // 上传图片
      const uploadedUrls = await this.uploadImages()

      // 调用云函数发布帖子
      const res = await wx.cloud.callFunction({
        name: 'unified-api',
        data: {
          action: 'addPost',
          service: 'community',
          data: {
            title: title.trim(),
            content: content.trim(),
            images: uploadedUrls,
            tags,
            category
          }
        }
      })

      wx.hideLoading()

      if (res.result && res.result.success) {
        wx.showToast({ title: '发布成功', icon: 'success' })
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      } else {
        throw new Error((res.result && res.result.error) || '发布失败')
      }
    } catch (err) {
      wx.hideLoading()
      console.error('发布帖子失败:', err)
      wx.showToast({ title: err.message || '发布失败，请重试', icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  },

  goBack() {
    if (this.data.title || this.data.content || this.data.images.length > 0) {
      wx.showModal({
        title: '提示',
        content: '放弃编辑的内容吗？',
        success: (res) => {
          if (res.confirm) wx.navigateBack()
        }
      })
    } else {
      wx.navigateBack()
    }
  }
})
