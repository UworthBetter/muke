/**
 * 云端数据管理器
 * 支持云端和本地数据管理
 */

const cloudService = require('./services/cloudService')
const logger = require('./logger').createPageLogger('CloudDataManager')

class CloudDataManager {
  constructor() {
    // 云端模型配置选项
    this.cloudModelConfig = {
      enabled: true, // 启用云端模型展示
      useCloudStorage: true, // 使用云存储
      securityEnabled: true, // 启用安全验证
      maxFileSize: 50 * 1024 * 1024, // 最大文件大小 50MB
      allowedExtensions: ['.glb', '.gltf', '.fbx'], // 允许的文件扩展名
      timeout: 30000, // 请求超时时间 30秒
      retryCount: 3, // 重试次数
      cacheEnabled: true, // 启用缓存
      cacheDuration: 3600000, // 缓存时长 1小时
      fallbackToLocal: true // 云端失败时降级到本地
    }
    
    this.fileCache = new Map() // 文件缓存：本地路径 -> 云存储URL
    this.securityCache = new Map() // 安全验证缓存
    this.useCloudStorage = false // 默认不使用云存储
    this.init()
  }

  /**
   * 初始化管理器 - 启用云服务
   */
  async init() {
    try {
      logger.info('正在初始化云数据管理器...')
      
      // 检查云服务是否可用
      if (cloudService.isAvailable()) {
        this.useCloudStorage = true
        logger.info('云数据管理器初始化成功，使用云端存储')
      } else {
        this.useCloudStorage = false
        logger.info('云数据管理器初始化成功，使用本地存储')
      }
    } catch (error) {
      logger.error('云数据管理器初始化失败:', error)
      this.useCloudStorage = false
    }
  }

  /**
   * 获取模型文件URL（支持云端和本地）
   */
  async getModelUrl(modelName) {
    const localPath = `assets/models/${modelName}.glb`
    
    console.log(`[CloudDataManager] 开始获取模型URL: ${modelName}, 本地路径: ${localPath}`)
    console.log(`[CloudDataManager] 云存储状态: ${this.useCloudStorage}`)
    
    // 如果缓存中存在，直接返回
    if (this.fileCache.has(localPath)) {
      const cachedUrl = this.fileCache.get(localPath)
      console.log(`[CloudDataManager] 使用缓存中的URL: ${cachedUrl}`)
      // 如果缓存URL为空，重新获取
      if (!cachedUrl) {
        console.log(`[CloudDataManager] 缓存URL为空，重新获取模型URL`)
        this.fileCache.delete(localPath)
      } else {
        return cachedUrl
      }
    }
    
    // 优先使用云端模型，失败时降级到本地
    let modelUrl
    if (this.useCloudStorage) {
      try {
        console.log(`[CloudDataManager] 尝试从云端加载模型: ${modelName}`)
        
        // 添加安全验证
        await this._validateCloudModelAccess(modelName)
        modelUrl = await this._getCloudModelUrl(modelName)
        console.log(`[CloudDataManager] 云端模型加载成功: ${modelName} -> ${modelUrl}`)
      } catch (error) {
        console.error(`[CloudDataManager] 云端模型加载失败，使用本地文件: ${modelName}`, error)
        modelUrl = this._getLocalModelUrl(localPath)
      }
    } else {
      // 使用本地文件
      console.log(`[CloudDataManager] 云存储未启用，使用本地文件: ${modelName}`)
      modelUrl = this._getLocalModelUrl(localPath)
    }
    
    // 确保modelUrl不为空
    if (!modelUrl) {
      console.warn(`[CloudDataManager] 模型URL为空，强制使用本地文件: ${modelName}`)
      modelUrl = this._getLocalModelUrl(localPath)
    }
    
    this.fileCache.set(localPath, modelUrl)
    console.log(`[CloudDataManager] 最终模型URL: ${modelUrl}`)
    return modelUrl
  }

  /**
   * 从云存储获取模型URL（增强版）
   */
  async _getCloudModelUrl(modelName) {
    // 由于云存储桶是私有权限，直接使用静态托管URL
    // 避免不必要的云存储API调用和错误
    try {
      // 检查安全缓存
      if (this.securityCache.has(modelName)) {
        const cacheEntry = this.securityCache.get(modelName)
        if (Date.now() - cacheEntry.timestamp < this.cloudModelConfig.cacheDuration) {
          logger.debug(`使用安全缓存中的模型: ${modelName}`)
          return cacheEntry.url
        }
      }
      
      // 直接使用静态托管URL，避免云存储API调用
      const staticUrl = await this._getStaticHostingUrl(modelName)
      logger.debug(`使用静态托管URL加载模型: ${modelName} -> ${staticUrl}`)
      
      // 缓存安全验证结果
      if (this.cloudModelConfig.cacheEnabled) {
        this.securityCache.set(modelName, {
          url: staticUrl,
          timestamp: Date.now(),
          modelName: modelName
        })
      }
      
      return staticUrl
    } catch (error) {
      logger.error(`静态托管URL获取失败: ${modelName}`, error)
      throw new Error(`获取模型URL失败: ${error.message}`)
    }
  }

  /**
   * 获取静态托管URL（备选方案）
   */
  async _getStaticHostingUrl(modelName) {
    // 使用静态托管域名直接访问
    const staticDomain = 'cloud1-6g9yfnola1764237-1381446991.tcloudbaseapp.com'
    const modelPath = `models/${modelName}.glb`
    
    // 直接构造静态托管URL
    const staticUrl = `https://${staticDomain}/${modelPath}`
    
    logger.debug(`构造静态托管URL: ${staticUrl}`)
    return staticUrl
  }

  /**
   * 带重试机制的云文件获取
   */
  async _getCloudFileUrlWithRetry(cloudPath, retryCount = 0) {
    try {
      logger.debug(`开始获取云存储临时URL: ${cloudPath}`)
      
      // 检查云存储是否可用
      if (!wx.cloud || !wx.cloud.getTempFileURL) {
        throw new Error('云存储API不可用')
      }
      
      const result = await wx.cloud.getTempFileURL({
        fileList: [cloudPath]
      })
      
      logger.debug(`云存储API返回结果:`, result)
      
      if (result.fileList && result.fileList.length > 0) {
        const fileInfo = result.fileList[0]
        if (fileInfo.tempFileURL) {
          logger.debug(`获取到临时URL: ${fileInfo.tempFileURL}`)
          return fileInfo.tempFileURL
        } else {
          logger.warn(`文件存在但无法获取临时URL: ${fileInfo.errMsg || '未知错误'}`)
          throw new Error(`文件存在但无法获取临时URL: ${fileInfo.errMsg || '未知错误'}`)
        }
      }
      
      logger.warn('文件列表为空，可能文件不存在，返回结果:', result)
      throw new Error('云存储文件不存在或路径错误')
    } catch (error) {
      if (retryCount < this.cloudModelConfig.retryCount) {
        logger.warn(`云文件获取失败，第${retryCount + 1}次重试:`, error)
        await this._sleep(1000 * (retryCount + 1)) // 指数退避
        return this._getCloudFileUrlWithRetry(cloudPath, retryCount + 1)
      }
      
      // 最后一次重试失败，提供更详细的错误信息
      if (error.message.includes('文件不存在')) {
        throw new Error(`云存储文件不存在: ${cloudPath}`)
      } else if (error.message.includes('路径错误')) {
        throw new Error(`云存储路径格式错误: ${cloudPath}`)
      } else {
        throw new Error(`云文件获取失败: ${error.message}`)
      }
    }
  }

  /**
   * 云端模型安全验证
   */
  async _validateCloudModelAccess(modelName) {
    if (!this.cloudModelConfig.securityEnabled) {
      return // 安全验证已禁用
    }
    
    // 验证文件扩展名
    const fileExtension = modelName.includes('.') ? 
      modelName.substring(modelName.lastIndexOf('.')) : '.glb'
    
    if (!this.cloudModelConfig.allowedExtensions.includes(fileExtension)) {
      throw new Error(`不支持的文件类型: ${fileExtension}`)
    }
    
    // 验证模型名称格式（防止路径遍历攻击）
    if (!this._isValidModelName(modelName)) {
      throw new Error(`无效的模型名称: ${modelName}`)
    }
    
    // 检查文件大小限制（通过云存储API）
    await this._checkFileSizeLimit(modelName)
    
    logger.debug(`云端模型安全验证通过: ${modelName}`)
  }

  /**
   * 验证模型名称格式
   */
  _isValidModelName(modelName) {
    // 防止路径遍历攻击
    if (modelName.includes('..') || modelName.includes('/') || modelName.includes('\\')) {
      return false
    }
    
    // 检查文件名长度和字符
    const validPattern = /^[a-zA-Z0-9\u4e00-\u9fa5\-_\s]+(\.(glb|gltf|fbx))?$/
    return validPattern.test(modelName)
  }

  /**
   * 检查文件大小限制
   */
  async _checkFileSizeLimit(modelName) {
    // 这里可以添加文件大小检查逻辑
    // 由于小程序环境限制，实际文件大小检查需要在云函数中实现
    // 这里只做基本的验证
    if (modelName.length > 255) {
      throw new Error('模型名称过长')
    }
  }

  /**
   * 睡眠函数
   */
  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * 获取本地模型URL
   */
  _getLocalModelUrl(localPath) {
    // 小程序本地文件路径
    return `/${localPath}`
  }

  /**
   * 批量获取多个模型URL
   */
  async getMultipleModelUrls(modelNames) {
    const results = {}
    
    for (const modelName of modelNames) {
      try {
        results[modelName] = await this.getModelUrl(modelName)
      } catch (error) {
        results[modelName] = null
        logger.error(`获取模型URL失败 ${modelName}:`, error)
      }
    }
    
    return results
  }

  /**
   * 清空文件缓存
   */
  clearCache() {
    this.fileCache.clear()
    logger.info('文件缓存已清空')
  }

  /**
   * 获取缓存状态
   */
  getCacheStatus() {
    return {
      totalCached: this.fileCache.size,
      useCloudStorage: this.useCloudStorage,
      cacheKeys: Array.from(this.fileCache.keys())
    }
  }

  /**
   * 检查文件是否存在（云存储或本地）
   */
  async checkFileExists(filePath) {
    if (this.useCloudStorage) {
      // 云存储检查（简化实现）
      try {
        await cloudStorageMigrator.getCloudFileUrl(filePath)
        return true
      } catch (error) {
        return false
      }
    } else {
      // 本地文件检查（小程序环境限制，简化实现）
      return true // 假设本地文件存在
    }
  }

  /**
   * 获取藏品详情
   */
  async getCollectionById(collectionId) {
    try {
      const result = await cloudService.getCollectionById(collectionId)

      if (!result || !result.success) {
        throw new Error(result?.message || '获取藏品详情失败')
      }

      const collection = result.data

      if (!collection) {
        throw new Error('藏品数据为空')
      }

      if (collection.modelPath) {
        const modelName = this._extractModelName(collection.modelPath)
        if (modelName) {
          try {
            const modelUrl = await this.getModelUrl(modelName)
            collection.cloudModelUrl = modelUrl
          } catch (error) {
            logger.warn(`无法为藏品 ${collectionId} 获取模型URL:`, error)
          }
        }
      }

      return collection
    } catch (error) {
      logger.warn(`云端获取藏品详情失败，尝试本地数据: ${collectionId}`, error)
      // 降级到本地数据
      return this._getLocalCollectionById(collectionId)
    }
  }

  /**
   * 从本地数据获取藏品详情
   */
  _getLocalCollectionById(collectionId) {
    try {
      const collectionData = require('./collectionData')
      const collection = collectionData.getCollectionById(collectionId)

      if (!collection) {
        throw new Error(`本地未找到藏品: ${collectionId}`)
      }

      logger.debug('使用本地藏品数据:', collection.title)
      return collection
    } catch (error) {
      logger.error(`本地数据也未找到藏品 ${collectionId}:`, error)
      throw new Error(`未找到藏品: ${collectionId}`)
    }
  }

  /**
   * 从模型路径提取模型名称
   */
  _extractModelName(modelPath) {
    if (!modelPath) return null
    
    // 支持多种路径格式
    const patterns = [
      /models\/(.+)\.glb$/,      // models/xxx.glb
      /assets\/models\/(.+)\.glb$/, // assets/models/xxx.glb
      /\/([^\/]+)\.glb$/         // /xxx.glb
    ]
    
    for (const pattern of patterns) {
      const match = modelPath.match(pattern)
      if (match && match[1]) {
        return match[1]
      }
    }
    
    return null
  }

  /**
   * 记录查看行为（本地版）
   */
  async recordView(collectionId, page = '') {
    return await cloudService.recordView(collectionId, page)
  }

  /**
   * 切换收藏状态（本地版）
   */
  async toggleFavorite(collectionId) {
    return await cloudService.toggleFavorite(collectionId)
  }

  async getUserFavorites(params = {}) {
    return await cloudService.getUserFavorites(params)
  }

  async removeFavorite(collectionId) {
    return await cloudService.removeFavorite(collectionId)
  }

  async submitFeedback(data = {}) {
    return await cloudService.submitFeedback(data)
  }
  
  /**
   * 获取热门藏品（本地版）
   */
  async getHotCollections(limit = 6) {
    return await cloudService.getHotCollections(limit)
  }

  /**
   * 检查是否使用云服务 - 已启用
   */
  isUsingCloud() {
    return true
  }

  /**
   * 获取管理器状态
   */
  getStatus() {
    const cloudService = require('./services/cloudService')
    return {
      useCloudStorage: this.useCloudStorage,
      cloudServiceAvailable: cloudService.isAvailable(),
      cacheSize: this.fileCache.size,
      initialized: true
    }
  }
}

// 创建单例实例
const cloudDataManager = new CloudDataManager()

module.exports = cloudDataManager
