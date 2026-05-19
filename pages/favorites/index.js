/**
 * 收藏页面 - 优化版
 * 使用优化的数据服务和性能监控
 */

const optimizedDataService = require('../../services/optimizedDataService')
const performanceMonitor = require('../../services/performanceMonitor')
const logger = require('../../utils/logger').createPageLogger('FavoritesPage')

Page({
  data: {
    favorites: [],
    loading: false,
    page: 1,
    pageSize: 20,
    hasMore: true,
    refreshing: false
  },

  onLoad() {
    logger.info('收藏页面加载开始')
    const startTime = Date.now()
    
    this._loadFavorites().finally(() => {
      const loadTime = Date.now() - startTime
      performanceMonitor.recordPageLoad('favorites', loadTime)
    })
  },

  onShow() {
    // 页面显示时刷新数据
    if (this.data.favorites.length > 0) {
      this._refreshFavorites()
    }
  },

  /**
   * 加载收藏列表
   */
  async _loadFavorites(isLoadMore = false) {
    if (this.data.loading) return

    this.setData({ loading: true })

    try {
      const startTime = Date.now()
      const { page, pageSize } = this.data
      
      // 获取用户ID（实际项目中应从用户登录信息获取）
      const userId = this._getCurrentUserId()
      
      // 使用优化的数据服务获取收藏的藏品
      const favorites = await optimizedDataService.getFavoriteCollections(userId, {
        page: isLoadMore ? page : 1,
        pageSize,
        useCache: !isLoadMore // 加载更多时不使用缓存
      })
      
      // 记录API性能
      const duration = Date.now() - startTime
      performanceMonitor.recordApiCall('getFavoriteCollections', duration, true)
      
      // 记录缓存命中情况
      performanceMonitor.recordCacheHit(!isLoadMore && favorites.length > 0)
      
      // 更新数据
      if (isLoadMore) {
        this.setData({
          favorites: [...this.data.favorites, ...favorites],
          page: page + 1,
          hasMore: favorites.length === pageSize,
          loading: false
        })
      } else {
        this.setData({
          favorites,
          page: 2,
          hasMore: favorites.length === pageSize,
          loading: false
        })
      }
      
      logger.info('收藏列表加载成功', { count: favorites.length, isLoadMore })
      
    } catch (error) {
      const duration = Date.now() - startTime
      performanceMonitor.recordApiCall('getFavoriteCollections', duration, false)
      
      logger.error('收藏列表加载失败', error)
      
      this.setData({ loading: false })
      
      wx.showToast({
        title: '加载失败',
        icon: 'error'
      })
    }
  },

  /**
   * 刷新收藏列表
   */
  async _refreshFavorites() {
    this.setData({ refreshing: true })

    try {
      const startTime = Date.now()
      const userId = this._getCurrentUserId()
      
      // 强制刷新，不使用缓存
      const favorites = await optimizedDataService.getFavoriteCollections(userId, {
        page: 1,
        pageSize: this.data.pageSize,
        useCache: false
      })
      
      const duration = Date.now() - startTime
      performanceMonitor.recordApiCall('getFavoriteCollections', duration, true)
      performanceMonitor.recordCacheHit(false) // 刷新不使用缓存
      
      this.setData({
        favorites,
        page: 2,
        hasMore: favorites.length === this.data.pageSize,
        refreshing: false
      })
      
      logger.info('收藏列表刷新成功', { count: favorites.length })
      
    } catch (error) {
      logger.error('收藏列表刷新失败', error)
      this.setData({ refreshing: false })
      
      wx.showToast({
        title: '刷新失败',
        icon: 'error'
      })
    }
  },

  /**
   * 处理下拉刷新
   */
  onPullDownRefresh() {
    this._refreshFavorites().finally(() => {
      wx.stopPullDownRefresh()
    })
  },

  /**
   * 处理上拉加载更多
   */
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this._loadFavorites(true)
    }
  },

  /**
   * 跳转到藏品详情
   */
  goToCollectionDetail(e) {
    const { id } = e.currentTarget.dataset
    
    // 记录用户行为
    this._recordUserAction('view_favorite_detail', { collectionId: id })
    
    wx.navigateTo({
      url: `/packages/models/model-generic-display/index?id=${id}`,
      fail: (error) => {
        logger.error('跳转藏品详情失败', error)
        wx.showToast({
          title: '跳转失败',
          icon: 'error'
        })
      }
    })
  },

  /**
   * 取消收藏
   */
  async removeFavorite(e) {
    const { id } = e.currentTarget.dataset
    const userId = this._getCurrentUserId()
    
    wx.showModal({
      title: '确认取消收藏',
      content: '确定要取消收藏这个藏品吗？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' })
          
          try {
            const startTime = Date.now()
            
            await optimizedDataService.removeFavorite(userId, id)
            
            const duration = Date.now() - startTime
            performanceMonitor.recordApiCall('removeFavorite', duration, true)
            
            // 从本地数据中移除
            const favorites = this.data.favorites.filter(item => item._id !== id)
            this.setData({ favorites })
            
            wx.hideLoading()
            wx.showToast({
              title: '取消收藏成功',
              icon: 'success'
            })
            
            // 记录用户行为
            this._recordUserAction('remove_favorite', { collectionId: id })
            
          } catch (error) {
            wx.hideLoading()
            logger.error('取消收藏失败', error)
            
            wx.showToast({
              title: '操作失败',
              icon: 'error'
            })
          }
        }
      }
    })
  },

  /**
   * 分享藏品
   */
  onShareAppMessage(e) {
    const { item } = e.target.dataset
    
    if (item) {
      // 记录用户行为
      this._recordUserAction('share_favorite', { collectionId: item._id })
      
      return {
        title: `看看这个藏品：${item.title}`,
        path: `/packages/models/model-generic-display/index?id=${item._id}`,
        imageUrl: item.imageUrl
      }
    }
    
    return {
      title: '我的收藏',
      path: '/pages/favorites/index'
    }
  },

  /**
   * 获取当前用户ID
   */
  _getCurrentUserId() {
    const storedUserId = wx.getStorageSync('userId')
    if (storedUserId) return storedUserId

    const visitorId = wx.getStorageSync('visitorId')
    if (visitorId) return visitorId

    const nextVisitorId = `visitor_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    wx.setStorageSync('visitorId', nextVisitorId)
    return nextVisitorId
  },

  /**
   * 记录用户行为
   */
  async _recordUserAction(action, data) {
    try {
      const userId = this._getCurrentUserId()
      await optimizedDataService.recordUserAction(userId, action, data)
    } catch (error) {
      logger.error('记录用户行为失败', error)
      // 不影响主流程，静默失败
    }
  },

  /**
   * 跳转到首页
   */
  navigateToHome() {
    wx.switchTab({
      url: '/pages/index/index',
      fail: (error) => {
        logger.error('跳转到首页失败', error)
        wx.showToast({
          title: '跳转失败',
          icon: 'error'
        })
      }
    })
  },

  /**
   * 查看性能数据（调试用）
   */
  viewPerformanceData() {
    const isDevelopment = typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'development'
    if (isDevelopment) {
      const report = performanceMonitor.getPerformanceReport()
      console.log('性能报告:', report)
      
      wx.showModal({
        title: '性能数据',
        content: `缓存命中率: ${report.summary.cacheHitRate}\n总请求: ${report.summary.totalRequests}\n错误率: ${report.summary.errorRate}`,
        showCancel: false
      })
    }
  }
})
