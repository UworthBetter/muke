/**
 * 性能监控面板组件
 * 显示应用性能数据，帮助开发者优化应用
 */

const performanceMonitor = require('../../services/performanceMonitor')
const optimizedCloudManager = require('../../utils/optimizedCloudManager')

Component({
  properties: {
    visible: {
      type: Boolean,
      value: false
    }
  },

  data: {
    report: null,
    isExpanded: false
  },

  methods: {
    /**
     * 显示面板
     */
    show() {
      this.setData({ visible: true })
      this._updateReport()
    },

    /**
     * 隐藏面板
     */
    hide() {
      this.setData({ visible: false })
    },

    /**
     * 切换展开状态
     */
    toggleExpanded() {
      this.setData({
        isExpanded: !this.data.isExpanded
      })
    },

    /**
     * 更新性能报告
     */
    _updateReport() {
      const report = performanceMonitor.getPerformanceReport()
      const cloudStatus = optimizedCloudManager.getCloudStatus()
      
      this.setData({
        report: {
          ...report,
          cloudStatus
        }
      })
    },

    /**
     * 刷新报告
     */
    onRefreshReport() {
      this._updateReport()
      wx.showToast({
        title: '报告已更新',
        icon: 'success'
      })
    },

    /**
     * 清除性能数据
     */
    onClearData() {
      wx.showModal({
        title: '确认清除',
        content: '确定要清除所有性能监控数据吗？',
        success: (res) => {
          if (res.confirm) {
            performanceMonitor.clearMetrics()
            this._updateReport()
            wx.showToast({
              title: '数据已清除',
              icon: 'success'
            })
          }
        }
      })
    },

    /**
     * 复制报告数据
     */
    onCopyReport() {
      const { report } = this.data
      const reportText = JSON.stringify(report, null, 2)
      
      wx.setClipboardData({
        data: reportText,
        success: () => {
          wx.showToast({
            title: '已复制到剪贴板',
            icon: 'success'
          })
        }
      })
    },

    /**
     * 重置云服务连接
     */
    onResetCloudConnection() {
      wx.showModal({
        title: '确认重置',
        content: '确定要重置云服务连接吗？',
        success: async (res) => {
          if (res.confirm) {
            wx.showLoading({ title: '重置中...' })
            
            try {
              await optimizedCloudManager.resetCloudConnection()
              this._updateReport()
              wx.hideLoading()
              
              wx.showToast({
                title: '连接已重置',
                icon: 'success'
              })
            } catch (error) {
              wx.hideLoading()
              wx.showToast({
                title: '重置失败',
                icon: 'error'
              })
            }
          }
        }
      })
    },

    /**
     * 清除缓存
     */
    onClearCache() {
      wx.showModal({
        title: '确认清除',
        content: '确定要清除所有缓存数据吗？',
        success: (res) => {
          if (res.confirm) {
            optimizedCloudManager.clearCache()
            this._updateReport()
            wx.showToast({
              title: '缓存已清除',
              icon: 'success'
            })
          }
        }
      })
    },

    /**
     * 获取建议级别样式
     */
    _getRecommendationClass(level) {
      switch (level) {
        case 'critical': return 'recommendation-critical'
        case 'warning': return 'recommendation-warning'
        default: return 'recommendation-info'
      }
    },

    /**
     * 格式化时间
     */
    _formatTime(ms) {
      if (ms < 1000) return `${ms}ms`
      return `${(ms / 1000).toFixed(1)}s`
    }
  },

  lifetimes: {
    attached() {
      // 定期更新报告
      this._updateTimer = setInterval(() => {
        if (this.data.visible) {
          this._updateReport()
        }
      }, 2000)
    },

    detached() {
      if (this._updateTimer) {
        clearInterval(this._updateTimer)
        this._updateTimer = null
      }
    }
  }
})