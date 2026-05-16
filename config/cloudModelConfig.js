/**
 * 云端模型展示配置
 * 支持云端模型连接配置和安全验证机制
 */

const logger = require('../utils/logger').createPageLogger('CloudModelConfig')

const cloudModelConfig = {
  // 云端模型展示功能开关
  enabled: true,
  
  // 云存储配置
  cloudStorage: {
    enabled: true,
    bucket: '636c-cloud1-6g9yfnola1764237-1381446991',
    envId: 'cloud1-6g9yfnola1764237',
    modelsPath: 'assets/models',
    previewsPath: 'assets/model_preview'
  },
  
  // 安全验证配置
  security: {
    enabled: true,
    maxFileSize: 50 * 1024 * 1024, // 50MB
    allowedExtensions: ['.glb', '.gltf', '.fbx'],
    timeout: 30000, // 30秒
    retryCount: 3,
    cacheEnabled: true,
    cacheDuration: 3600000, // 1小时
    validateModelName: true, // 验证模型名称格式
    preventPathTraversal: true // 防止路径遍历攻击
  },
  
  // 加载策略配置
  loadingStrategy: {
    fallbackToLocal: true, // 云端失败时降级到本地
    preloadEnabled: true, // 启用预加载
    lazyLoadEnabled: true, // 启用懒加载
    progressiveLoad: true, // 渐进式加载
    showLoadingState: true // 显示加载状态
  },
  
  // 性能优化配置
  performance: {
    compressionEnabled: true, // 启用压缩
    cacheStrategy: 'memory-first', // 缓存策略: memory-first, storage-first
    maxCacheSize: 100, // 最大缓存数量
    cleanupInterval: 300000 // 清理间隔 5分钟
  },
  
  // 监控和日志配置
  monitoring: {
    enabled: true,
    logLevel: 'info', // debug, info, warn, error
    trackErrors: true,
    trackPerformance: true,
    reportToCloud: true // 错误报告到云端
  },
  
  // 用户界面配置
  ui: {
    showCloudStatus: true, // 显示云端状态
    showProgressBar: true, // 显示进度条
    statusPosition: 'top', // 状态位置: top, bottom, overlay
    autoHideSuccess: true, // 自动隐藏成功状态
    successDuration: 3000 // 成功状态显示时长
  }
}

/**
 * 获取云端模型配置
 */
function getConfig() {
  return {
    ...cloudModelConfig,
    // 动态计算配置
    isCloudAvailable: () => {
      try {
        const cloudService = require('../utils/services/cloudService')
        return cloudService.isAvailable()
      } catch (error) {
        logger.warn('检查云服务可用性失败:', error)
        return false
      }
    }
  }
}

/**
 * 更新配置
 */
function updateConfig(newConfig) {
  Object.assign(cloudModelConfig, newConfig)
  logger.info('云端模型配置已更新', newConfig)
}

/**
 * 重置为默认配置
 */
function resetConfig() {
  const defaultConfig = {
    enabled: true,
    cloudStorage: {
      enabled: true,
      bucket: '636c-cloud1-6g9yfnola1764237-1381446991',
      envId: 'cloud1-6g9yfnola1764237',
      modelsPath: 'assets/models',
      previewsPath: 'assets/model_preview'
    },
    security: {
      enabled: true,
      maxFileSize: 50 * 1024 * 1024,
      allowedExtensions: ['.glb', '.gltf', '.fbx'],
      timeout: 30000,
      retryCount: 3,
      cacheEnabled: true,
      cacheDuration: 3600000,
      validateModelName: true,
      preventPathTraversal: true
    },
    loadingStrategy: {
      fallbackToLocal: true,
      preloadEnabled: true,
      lazyLoadEnabled: true,
      progressiveLoad: true,
      showLoadingState: true
    }
  }
  
  Object.assign(cloudModelConfig, defaultConfig)
  logger.info('云端模型配置已重置为默认值')
}

/**
 * 验证配置有效性
 */
function validateConfig() {
  const errors = []
  
  if (typeof cloudModelConfig.enabled !== 'boolean') {
    errors.push('enabled 必须为布尔值')
  }
  
  if (cloudModelConfig.security.enabled && !Array.isArray(cloudModelConfig.security.allowedExtensions)) {
    errors.push('allowedExtensions 必须为数组')
  }
  
  if (cloudModelConfig.security.maxFileSize <= 0) {
    errors.push('maxFileSize 必须大于0')
  }
  
  if (errors.length > 0) {
    logger.error('配置验证失败:', errors)
    return false
  }
  
  return true
}

/**
 * 获取配置摘要
 */
function getConfigSummary() {
  return {
    enabled: cloudModelConfig.enabled,
    cloudStorageEnabled: cloudModelConfig.cloudStorage.enabled,
    securityEnabled: cloudModelConfig.security.enabled,
    fallbackToLocal: cloudModelConfig.loadingStrategy.fallbackToLocal,
    isCloudAvailable: getConfig().isCloudAvailable()
  }
}

module.exports = {
  getConfig,
  updateConfig,
  resetConfig,
  validateConfig,
  getConfigSummary
}