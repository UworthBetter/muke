/**
 * 性能监控服务
 * 监控小程序性能指标，提供优化建议
 */

const optimizedCloudManager = require('../utils/optimizedCloudManager')
const logger = require('../utils/logger').createServiceLogger('PerformanceMonitor')

class PerformanceMonitor {
  constructor() {
    this.metrics = {
      pageLoad: {},
      apiCall: {},
      cacheHit: { hits: 0, total: 0 },
      errorCount: 0,
      totalRequests: 0
    }
    this.startTime = Date.now()
    this.isMonitoring = false
  }

  /**
   * 开始性能监控
   */
  startMonitoring() {
    this.isMonitoring = true
    this.startTime = Date.now()
    logger.info('性能监控已启动')
  }

  /**
   * 记录页面加载时间
   */
  recordPageLoad(pageName, loadTime) {
    if (!this.isMonitoring) return
    
    this.metrics.pageLoad[pageName] = this.metrics.pageLoad[pageName] || []
    this.metrics.pageLoad[pageName].push(loadTime)
    
    logger.info(`页面加载记录: ${pageName}, 耗时: ${loadTime}ms`)
    
    // 如果页面加载时间超过阈值，记录警告
    if (loadTime > 2000) {
      logger.warn(`页面加载缓慢: ${pageName}, 耗时: ${loadTime}ms`)
    }
  }

  /**
   * 记录API调用性能
   */
  recordApiCall(apiName, duration, success = true) {
    if (!this.isMonitoring) return
    
    this.metrics.apiCall[apiName] = this.metrics.apiCall[apiName] || []
    this.metrics.apiCall[apiName].push({ duration, success, timestamp: Date.now() })
    this.metrics.totalRequests++
    
    if (!success) {
      this.metrics.errorCount++
    }
    
    logger.info(`API调用记录: ${apiName}, 耗时: ${duration}ms, 成功: ${success}`)
    
    // 如果API响应时间超过阈值，记录警告
    if (duration > 3000) {
      logger.warn(`API响应缓慢: ${apiName}, 耗时: ${duration}ms`)
    }
  }

  /**
   * 记录缓存命中情况
   */
  recordCacheHit(hit) {
    if (!this.isMonitoring) return
    
    this.metrics.cacheHit.total++
    if (hit) {
      this.metrics.cacheHit.hits++
    }
  }

  /**
   * 计算缓存命中率
   */
  getCacheHitRate() {
    if (this.metrics.cacheHit.total === 0) return 0
    return (this.metrics.cacheHit.hits / this.metrics.cacheHit.total * 100).toFixed(2)
  }

  /**
   * 获取平均页面加载时间
   */
  getAveragePageLoadTime(pageName) {
    if (!this.metrics.pageLoad[pageName] || this.metrics.pageLoad[pageName].length === 0) {
      return 0
    }
    
    const times = this.metrics.pageLoad[pageName]
    const sum = times.reduce((acc, time) => acc + time, 0)
    return (sum / times.length).toFixed(2)
  }

  /**
   * 获取API平均响应时间
   */
  getAverageApiTime(apiName) {
    if (!this.metrics.apiCall[apiName] || this.metrics.apiCall[apiName].length === 0) {
      return 0
    }
    
    const calls = this.metrics.apiCall[apiName]
    const successfulCalls = calls.filter(call => call.success)
    
    if (successfulCalls.length === 0) return 0
    
    const sum = successfulCalls.reduce((acc, call) => acc + call.duration, 0)
    return (sum / successfulCalls.length).toFixed(2)
  }

  /**
   * 计算错误率
   */
  getErrorRate() {
    if (this.metrics.totalRequests === 0) return 0
    return (this.metrics.errorCount / this.metrics.totalRequests * 100).toFixed(2)
  }

  /**
   * 获取完整的性能报告
   */
  getPerformanceReport() {
    const runTime = Date.now() - this.startTime
    const report = {
      summary: {
        monitoringTime: this.formatDuration(runTime),
        totalRequests: this.metrics.totalRequests,
        errorCount: this.metrics.errorCount,
        errorRate: `${this.getErrorRate()}%`,
        cacheHitRate: `${this.getCacheHitRate()}%`
      },
      pageLoad: {},
      apiCall: {},
      recommendations: []
    }

    // 计算各页面平均加载时间
    Object.keys(this.metrics.pageLoad).forEach(pageName => {
      report.pageLoad[pageName] = {
        averageLoadTime: `${this.getAveragePageLoadTime(pageName)}ms`,
        loadCount: this.metrics.pageLoad[pageName].length
      }
    })

    // 计算各API平均响应时间
    Object.keys(this.metrics.apiCall).forEach(apiName => {
      const calls = this.metrics.apiCall[apiName]
      const successCount = calls.filter(call => call.success).length
      const failureCount = calls.length - successCount
      
      report.apiCall[apiName] = {
        averageResponseTime: `${this.getAverageApiTime(apiName)}ms`,
        callCount: calls.length,
        successCount,
        failureCount
      }
    })

    // 生成优化建议
    report.recommendations = this.generateRecommendations()

    return report
  }

  /**
   * 生成性能优化建议
   */
  generateRecommendations() {
    const recommendations = []
    
    // 缓存命中率建议
    const cacheHitRate = parseFloat(this.getCacheHitRate())
    if (cacheHitRate < 50) {
      recommendations.push({
        type: 'cache',
        level: 'warning',
        message: `缓存命中率较低(${cacheHitRate}%)，建议调整缓存策略或增加缓存时长`
      })
    }

    // 错误率建议
    const errorRate = parseFloat(this.getErrorRate())
    if (errorRate > 10) {
      recommendations.push({
        type: 'error',
        level: 'critical',
        message: `错误率较高(${errorRate}%)，需要检查网络连接和服务稳定性`
      })
    }

    // 页面加载时间建议
    Object.keys(this.metrics.pageLoad).forEach(pageName => {
      const avgTime = parseFloat(this.getAveragePageLoadTime(pageName))
      if (avgTime > 2000) {
        recommendations.push({
          type: 'page_load',
          level: 'warning',
          message: `页面"${pageName}"加载较慢(${avgTime}ms)，建议优化资源加载或实现懒加载`
        })
      }
    })

    // API响应时间建议
    Object.keys(this.metrics.apiCall).forEach(apiName => {
      const avgTime = parseFloat(this.getAverageApiTime(apiName))
      if (avgTime > 3000) {
        recommendations.push({
          type: 'api',
          level: 'warning',
          message: `API"${apiName}"响应较慢(${avgTime}ms)，建议优化查询或增加缓存`
        })
      }
    })

    return recommendations
  }

  /**
   * 格式化持续时间
   */
  formatDuration(ms) {
    if (ms < 1000) return `${ms}ms`
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
    return `${(ms / 60000).toFixed(1)}min`
  }

  /**
   * 停止性能监控
   */
  stopMonitoring() {
    this.isMonitoring = false
    logger.info('性能监控已停止')
  }

  /**
   * 清除性能数据
   */
  clearMetrics() {
    this.metrics = {
      pageLoad: {},
      apiCall: {},
      cacheHit: { hits: 0, total: 0 },
      errorCount: 0,
      totalRequests: 0
    }
    this.startTime = Date.now()
    logger.info('性能数据已清除')
  }

  /**
   * 获取当前性能数据
   */
  getCurrentMetrics() {
    return {
      ...this.metrics,
      runTime: Date.now() - this.startTime,
      isMonitoring: this.isMonitoring
    }
  }
}

// 导出单例实例
const performanceMonitor = new PerformanceMonitor()
module.exports = performanceMonitor