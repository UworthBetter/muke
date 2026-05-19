/**
 * 统一云服务层
 * 整合cloudService和tcbService，提供统一的API接口
 */

// 小程序环境兼容性处理
let config = null
try {
  config = require('../../config/index.js')
} catch (error) {
  // 如果配置文件加载失败，使用默认配置
  config = {
    cloud: {
      tcb: {
        envId: 'cloud1-6g9yfnola1764237',
        region: 'ap-shanghai',
        traceUser: true
      }
    },
    api: {
      collections: {
        getList: 'tcb-collections',
        getById: 'tcb-collections',
        search: 'tcb-collections',
        getHot: 'tcb-collections'
      },
      user: {
        toggleFavorite: 'user',
        getFavorites: 'user',
        recordView: 'user',
        getUserStats: 'user'
      },
      models: {
        scanModels: 'model-manager',
        getModelInfo: 'model-manager',
        updateModel: 'model-manager'
      }
    },
    errorHandling: {
      retry: {
        maxAttempts: 3,
        delay: 1000
      }
    }
  }
}

const logger = require('../logger').createPageLogger('UnifiedService')

class UnifiedService {
  constructor() {
    this.initialized = false
    this.useTCB = true // 默认使用TCB
    this.init()
  }

  /**
   * 初始化云服务 - 启用TCB连接
   */
  async init() {
    try {
      logger.info('正在初始化云服务...')
      
      // 初始化云开发环境
      wx.cloud.init({
        env: 'cloud1-6g9yfnola1764237',
        traceUser: true
      })
      
      // 获取数据库实例
      this.db = wx.cloud.database()
      this.useTCB = true
      this.initialized = true
      
      logger.info('云服务初始化成功')
    } catch (error) {
      logger.error('云服务初始化失败:', error)
      this.useTCB = false
      this.initialized = true
      this.db = null
    }
  }

  /**
   * 获取数据库实例
   */
  getDatabase() {
    if (!this.initialized) {
      throw new Error('云服务未初始化')
    }
    return this.db
  }

  /**
   * 调用云函数（统一接口）
   */
  async callFunction(functionName, action, data = {}, service) {
    if (!this.initialized) {
      throw new Error('云服务未初始化')
    }
    
    try {
      const payload = { action, data }
      if (service) payload.service = service
      
      const result = await wx.cloud.callFunction({
        name: functionName,
        data: payload
      })
      
      return result.result
    } catch (error) {
      logger.error(`调用云函数 ${functionName}.${action} 失败:`, error)
      throw this._wrapError(error, functionName, action)
    }
  }

  /**
   * 获取藏品列表
   */
  async getCollections(params = {}) {
    return await this.callFunction(
      config.api.collections.getList,
      'getList',
      params
    )
  }

  /**
   * 根据ID获取藏品详情
   */
  async getCollectionById(id) {
    return await this.callFunction(
      config.api.collections.getById,
      'getById',
      { id }
    )
  }

  /**
   * 搜索藏品
   */
  async searchCollections(keyword, params = {}) {
    return await this.callFunction(
      config.api.collections.search,
      'search',
      { keyword, ...params }
    )
  }

  /**
   * 获取热门藏品
   */
  async getHotCollections(limit = 6) {
    return await this.callFunction(
      config.api.collections.getHot,
      'getHot',
      { limit }
    )
  }

  /**
   * 切换收藏状态
   */
  async toggleFavorite(collectionId) {
    return await this.callFunction(
      config.api.user.toggleFavorite,
      'toggleFavorite',
      { collectionId }
    )
  }

  /**
   * 获取用户收藏列表
   */
  async getFavorites(params = {}) {
    return await this.callFunction(
      config.api.user.getFavorites,
      'getFavorites',
      params
    )
  }

  /**
   * 记录用户浏览行为
   */
  async recordView(collectionId, page = '') {
    return await this.callFunction(
      config.api.user.recordView,
      'recordView',
      { collectionId, page }
    )
  }

  /**
   * 获取用户统计信息
   */
  async getUserStats() {
    return await this.callFunction(
      config.api.user.getUserStats,
      'getUserStats'
    )
  }

  /**
   * 扫描模型文件
   */
  async scanModels() {
    return await this.callFunction(
      config.api.models.scanModels,
      'scanModels'
    )
  }

  /**
   * 获取模型信息
   */
  async getModelInfo(modelPath) {
    return await this.callFunction(
      config.api.models.getModelInfo,
      'getModelInfo',
      { modelPath }
    )
  }

  /**
   * 上传文件到云存储
   */
  async uploadFile(filePath, cloudPath) {
    if (!this.initialized) {
      throw new Error('云服务未初始化')
    }
    
    try {
      const result = await wx.cloud.uploadFile({
        cloudPath: cloudPath,
        filePath: filePath
      })
      
      return result.fileID
    } catch (error) {
      logger.error('文件上传失败:', error)
      throw this._wrapError(error, 'storage', 'uploadFile')
    }
  }

  /**
   * 从云存储下载文件
   */
  async downloadFile(fileID) {
    if (!this.initialized) {
      throw new Error('云服务未初始化')
    }
    
    try {
      const result = await wx.cloud.downloadFile({
        fileID: fileID
      })
      
      return result.tempFilePath
    } catch (error) {
      logger.error('文件下载失败:', error)
      throw this._wrapError(error, 'storage', 'downloadFile')
    }
  }

  /**
   * 检查云服务是否可用
   */
  isAvailable() {
    return this.initialized && this.useTCB
  }

  /**
   * 获取服务状态信息
   */
  getStatus() {
    return {
      initialized: this.initialized,
      useTCB: this.useTCB,
      envId: config.cloud.tcb.envId
    }
  }

  // ── 社区/帖子相关 ──────────────────────────────────────────────────

  /**
   * 获取帖子详情
   */
  async getPostById(postId) {
    return await this.callFunction(
      config.api.community.getComments, // 复用 unified-api
      'getPostById',
      { postId },
      'community'
    )
  }

  /**
   * 获取帖子评论列表
   */
  async getComments(postId, params = {}) {
    return await this.callFunction(
      config.api.community.getComments,
      'getComments',
      { modelId: postId, ...params },
      'community'
    )
  }

  /**
   * 添加评论
   */
  async addComment(postId, content) {
    return await this.callFunction(
      config.api.community.addComment,
      'addComment',
      { modelId: postId, content },
      'community'
    )
  }

  /**
   * 添加回复
   */
  async addReply(commentId, content) {
    return await this.callFunction(
      config.api.community.addReply,
      'addReply',
      { commentId, content },
      'community'
    )
  }

  /**
   * 切换帖子点赞
   */
  async togglePostLike(postId) {
    return await this.callFunction(
      config.api.community.toggleLike,
      'togglePostLike',
      { postId },
      'community'
    )
  }

  /**
   * 切换关注状态
   */
  async toggleFollow(targetUserId) {
    return await this.callFunction(
      config.api.community.toggleLike,
      'toggleFollow',
      { targetUserId },
      'community'
    )
  }

  /**
   * 举报内容
   */
  async reportContent(targetId, targetType, reason) {
    return await this.callFunction(
      config.api.community.toggleLike,
      'reportContent',
      { targetId, targetType, reason },
      'community'
    )
  }

  /**
   * 包装错误信息
   */
  _wrapError(error, service, operation) {
    return {
      code: error.errCode || 'UNKNOWN_ERROR',
      message: `${service}.${operation} 失败: ${error.errMsg || error.message}`,
      originalError: error,
      timestamp: new Date().toISOString()
    }
  }

  /**
   * 重试机制
   */
  async _retry(operation, maxAttempts = config.errorHandling.retry.maxAttempts) {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation()
      } catch (error) {
        if (attempt === maxAttempts) {
          throw error
        }
        
        logger.warn(`操作失败，第${attempt}次重试:`, error)
        await this._sleep(config.errorHandling.retry.delay * attempt)
      }
    }
  }

  /**
   * 延时函数
   */
  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

// 创建单例实例
const unifiedService = new UnifiedService()

module.exports = unifiedService