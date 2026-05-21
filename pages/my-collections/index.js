const cloudDataManager = require('../../utils/cloudDataManager')
const logger = require('../../utils/logger').createPageLogger('MyCollections')

Page({
  data: {
    collections: [],
    loading: false,
    page: 1,
    pageSize: 12,
    hasMore: true
  },

  onLoad() {
    this.loadCollections()
  },

  onShow() {
    if (this.data.collections.length > 0) {
      this.refreshCollections()
    }
  },

  onPullDownRefresh() {
    this.refreshCollections().finally(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadCollections(true)
    }
  },

  async refreshCollections() {
    this.setData({ page: 1, hasMore: true })
    await this.loadCollections(false)
  },

  async loadCollections(isLoadMore = false) {
    if (this.data.loading) return

    this.setData({ loading: true })
    const page = isLoadMore ? this.data.page : 1

    try {
      const result = await cloudDataManager.getUserFavorites({
        page,
        pageSize: this.data.pageSize
      })

      if (!result || !result.success) {
        throw new Error(result && result.error ? result.error : '加载失败')
      }

      const data = result.data || {}
      const list = (data.list || []).map(item => ({
        ...item,
        id: item._id || item.id,
        imageUrl: item.image || item.previewPath || 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/default-preview.jpg',
        title: item.title || item.name || '未命名藏品',
        creator: item.creator || item.author || '年画艺术家'
      }))

      this.setData({
        collections: isLoadMore ? this.data.collections.concat(list) : list,
        page: page + 1,
        hasMore: !!(data.pagination && data.pagination.hasNext),
        loading: false
      })
    } catch (error) {
      logger.error('加载我的收藏失败:', error)
      this.setData({ loading: false })
      wx.showToast({
        title: error.message || '加载失败',
        icon: 'none'
      })
    }
  },

  goToCollectionDetail(e) {
    const { id } = e.currentTarget.dataset
    if (!id) return
    wx.navigateTo({
      url: `/pages/collection-detail/index?id=${encodeURIComponent(id)}`
    })
  },

  removeFavorite(e) {
    const { id } = e.currentTarget.dataset
    if (!id) return

    wx.showModal({
      title: '取消收藏',
      content: '确定从我的收藏中移除该藏品吗？',
      success: async (res) => {
        if (!res.confirm) return

        wx.showLoading({ title: '处理中...' })
        try {
          const result = await cloudDataManager.removeFavorite(id)
          if (!result || !result.success) {
            throw new Error(result && result.error ? result.error : '取消失败')
          }

          this.setData({
            collections: this.data.collections.filter(item => item.id !== id)
          })
          wx.showToast({ title: '已取消收藏', icon: 'success' })
        } catch (error) {
          logger.error('取消收藏失败:', error)
          wx.showToast({ title: error.message || '操作失败', icon: 'none' })
        } finally {
          wx.hideLoading()
        }
      }
    })
  },

  goExplore() {
    wx.switchTab({ url: '/pages/art-gallery/index' })
  },

  goBack() {
    wx.navigateBack({
      delta: 1,
      fail: () => wx.switchTab({ url: '/pages/profile/index' })
    })
  }
})
