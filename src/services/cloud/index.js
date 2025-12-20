/**
 * 统一云服务管理器
 * 提供数据库、存储、云函数等统一接口
 * 支持缓存、重试、错误处理等高级功能
 */

const config = require('../../../config/index.js')
const logger = require('../../../utils/logger').createPageLogger('CloudService')

class CloudService {
  constructor() {
    this.initialized = false
    this.db = null
    this.cache = new Map()
    this.cacheTimeout = config.performance.cache.ttl
  }

  /**
   * 初始化云服务
   */
  async init() {
    if (this.initialized) return

    try {
      logger.info('正在初始化云服务...')

      if (!wx.cloud) {
        throw new Error('云开发SDK未加载')
      }

      // 初始化云开发环境
      wx.cloud.init({
        env: config.cloud.tcb.envId,
        traceUser: config.cloud.tcb.traceUser
      })

      // 获取数据库实例
      this.db = wx.cloud.database()
      this.initialized = true

      logger.info('云服务初始化成功')
      return true
    } catch (error) {
      logger.error('云服务初始化失败:', error)
      this.initialized = false
      throw error
    }
  }

  /**
   * 获取数据库实例
   */
  getDB() {
    if (!this.initialized || !this.db) {
      throw new Error('云服务未初始化')
    }
    return this.db
  }

  /**
   * 调用云函数（带重试机制）
   */
  async callFunction(name, data = {}, options = {}) {
    const {
      retryCount = config.errorHandling.retry.maxAttempts,
      timeout = config.errorHandling.timeout.apiCall,
      useCache = false,
      cacheKey = null
    } = options

    // 检查缓存
    if (useCache && cacheKey && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey)
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        logger.debug(`使用缓存数据: ${cacheKey}`)
        return cached.data
      }
    }

    let lastError = null
    
    for (let attempt = 0; attempt <= retryCount; attempt++) {
      try {
        logger.debug(`调用云函数: ${name} (尝试 ${attempt + 1}/${retryCount + 1})`)
        
        const result = await Promise.race([
          wx.cloud.callFunction({
            name,
            data
          }),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('请求超时')), timeout)
          )
        ])
        
        // 缓存结果
        if (useCache && cacheKey) {
          this.cache.set(cacheKey, {
            data: result.result,
            timestamp: Date.now()
          })
        }
        
        logger.debug(`云函数调用成功: ${name}`)
        return result.result
        
      } catch (error) {
        lastError = error
        logger.error(`云函数调用失败: ${name} (尝试 ${attempt + 1})`, error)
        
        if (attempt < retryCount) {
          // 指数退避
          const delay = Math.min(
            config.errorHandling.retry.delay * Math.pow(2, attempt),
            5000
          )
          await new Promise(resolve => setTimeout(resolve, delay))
        }
      }
    }
    
    throw lastError
  }

  /**
   * 获取藏品列表
   */
  async getCollections(params = {}) {
    const {
      page = 1,
      pageSize = config.constants.PAGE_SIZE.collections,
      type,
      keyword,
      sortBy = 'createTime',
      sortOrder = 'desc'
    } = params

    const cacheKey = `collections_${JSON.stringify({ page, pageSize, type, keyword, sortBy, sortOrder })}`
    
    return this.callFunction(
      config.api.collections.getList,
      {
        action: 'getList',
        service: 'collections',
        data: {
          page,
          pageSize,
          type,
          keyword,
          sortBy,
          sortOrder
        }
      },
      {
        useCache: page === 1, // 只缓存第一页
        cacheKey
      }
    )
  }

  /**
   * 根据ID获取藏品详情
   */
  async getCollectionById(id) {
    const cacheKey = `collection_${id}`
    
    return this.callFunction(
      config.api.collections.getById,
      {
        action: 'getById',
        service: 'collections',
        data: { id }
      },
      {
        useCache: true,
        cacheKey
      }
    )
  }

  /**
   * 搜索藏品
   */
  async searchCollections(keyword, params = {}) {
    return this.callFunction(
      config.api.collections.search,
      {
        action: 'search',
        service: 'collections',
        data: {
          keyword,
          ...params
        }
      }
    )
  }

  /**
   * 获取热门藏品
   */
  async getHotCollections(limit = config.constants.PAGE_SIZE.hotModels) {
    const cacheKey = `hotCollections_${limit}`
    
    return this.callFunction(
      config.api.collections.getHot,
      {
        action: 'getHot',
        service: 'collections',
        data: { limit }
      },
      {
        useCache: true,
        cacheKey
      }
    )
  }

  /**
   * 获取云存储文件的临时URL
   */
  async getTempFileURL(fileList) {
    if (!Array.isArray(fileList)) {
      fileList = [fileList]
    }

    try {
      const result = await wx.cloud.getTempFileURL({ fileList })
      
      // 转换为Map格式方便使用
      const urlMap = {}
      if (result.fileList) {
        result.fileList.forEach(file => {
          if (file.tempFileURL) {
            urlMap[file.fileID] = file.tempFileURL
          }
        })
      }
      
      return urlMap
    } catch (error) {
      logger.error('获取云存储临时URL失败:', error)
      throw error
    }
  }

  /**
   * 清除缓存
   */
  clearCache(pattern = null) {
    if (pattern) {
      // 清除匹配模式的缓存
      for (const key of this.cache.keys()) {
        if (key.includes(pattern)) {
          this.cache.delete(key)
        }
      }
    } else {
      // 清除所有缓存
      this.cache.clear()
    }
    logger.info(`缓存已清除: ${pattern ? '模式 ' + pattern : '全部'}`)
  }

  /**
   * 获取云服务状态
   */
  getStatus() {
    return {
      initialized: this.initialized,
      cacheSize: this.cache.size,
      envId: config.cloud.tcb.envId,
      region: config.cloud.tcb.region
    }
  }
}

// 创建单例实例
const cloudService = new CloudService()

module.exports = cloudService