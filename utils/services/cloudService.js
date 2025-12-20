/**
 * 云开发服务层
 * 封装云函数调用，提供统一的API接口
 */

class CloudService {
  constructor() {
    this.initialized = false
    this.init()
  }

  /**
   * 初始化云开发环境 - 启用云服务
   */
  async init() {
    try {
      console.log('正在初始化云开发环境...')
      
      // 初始化云开发环境
      wx.cloud.init({
        env: 'cloud1-6g9yfnola1764237',
        traceUser: true
      })
      
      this.initialized = true
      console.log('云开发环境初始化成功')
    } catch (error) {
      console.error('云开发环境初始化失败:', error)
      this.initialized = false
    }
  }

  /**
   * 调用云函数
   */
  async callFunction(name, data = {}) {
    if (!this.initialized) {
      throw new Error('云开发环境未初始化')
    }
    
    try {
      const result = await wx.cloud.callFunction({
        name: name,
        data: data
      })
      
      return result.result
    } catch (error) {
      console.error(`调用云函数 ${name} 失败:`, error)
      throw error
    }
  }

  /**
   * 获取藏品列表 - 使用已存在的tcb-collections函数
   */
  async getCollections(params = {}) {
    return await this.callFunction('tcb-collections', {
      action: 'getList',
      data: params
    })
  }

  /**
   * 根据ID获取藏品详情 - 使用已存在的tcb-collections函数
   */
  async getCollectionById(id) {
    return await this.callFunction('tcb-collections', {
      action: 'getById',
      data: { id }
    })
  }

  /**
   * 搜索藏品 - 使用已存在的tcb-collections函数
   */
  async searchCollections(keyword, params = {}) {
    return await this.callFunction('tcb-collections', {
      action: 'search',
      data: { keyword, ...params }
    })
  }

  /**
   * 获取热门藏品 - 使用已存在的tcb-collections函数
   */
  async getHotCollections(limit = 6) {
    return await this.callFunction('tcb-collections', {
      action: 'getHot',
      data: { limit }
    })
  }

  /**
   * 切换收藏状态
   */
  async toggleFavorite(collectionId) {
    return await this.callFunction('tcb-collections', {
      action: 'toggleFavorite',
      data: { collectionId }
    })
  }

  /**
   * 获取用户收藏列表
   */
  async getFavorites(params = {}) {
    return await this.callFunction('tcb-collections', {
      action: 'getFavorites',
      data: params
    })
  }

  /**
   * 记录用户行为（浏览、收藏等）
   */
  async recordUserAction(data) {
    return await this.callFunction('tcb-collections', {
      action: 'recordUserAction',
      data: data
    })
  }

  /**
   * 获取用户行为记录
   */
  async getUserActions(params = {}) {
    return await this.callFunction('tcb-collections', {
      action: 'getUserActions',
      data: params
    })
  }

  /**
   * 按类型获取藏品
   */
  async getCollectionsByType(params = {}) {
    return await this.callFunction('tcb-collections', {
      action: 'getCollectionsByType',
      data: params
    })
  }

  /**
   * 获取用户收藏列表
   */
  async getFavorites(params = {}) {
    return await this.callFunction('user', {
      action: 'getFavorites',
      data: params
    })
  }

  /**
   * 记录用户浏览行为
   */
  async recordView(collectionId, page = '') {
    return await this.callFunction('user', {
      action: 'recordView',
      data: { collectionId, page }
    })
  }

  /**
   * 获取用户统计信息
   */
  async getUserStats() {
    return await this.callFunction('user', {
      action: 'getUserStats'
    })
  }

  /**
   * 上传文件到云存储
   */
  async uploadFile(filePath, cloudPath) {
    if (!this.initialized) {
      throw new Error('云开发环境未初始化')
    }
    
    try {
      const result = await wx.cloud.uploadFile({
        cloudPath: cloudPath,
        filePath: filePath
      })
      
      return result.fileID
    } catch (error) {
      console.error('文件上传失败:', error)
      throw error
    }
  }

  /**
   * 从云存储下载文件
   */
  async downloadFile(fileID) {
    if (!this.initialized) {
      throw new Error('云开发环境未初始化')
    }
    
    try {
      const result = await wx.cloud.downloadFile({
        fileID: fileID
      })
      
      return result.tempFilePath
    } catch (error) {
      console.error('文件下载失败:', error)
      throw error
    }
  }

  /**
   * 获取云数据库实例
   */
  getDatabase() {
    if (!this.initialized) {
      throw new Error('云开发环境未初始化')
    }
    
    return wx.cloud.database()
  }

  /**
   * 检查云开发是否可用
   */
  isAvailable() {
    return this.initialized
  }

  /**
   * 获取云存储文件的临时URL
   */
  async getTempFileURL(cloudPath) {
    if (!this.initialized) {
      throw new Error('云开发环境未初始化')
    }
    
    try {
      const result = await wx.cloud.getTempFileURL({
        fileList: [cloudPath]
      })
      
      if (result.fileList && result.fileList.length > 0) {
        const fileInfo = result.fileList[0]
        if (fileInfo.tempFileURL) {
          return fileInfo.tempFileURL
        } else {
          throw new Error(`文件存在但无法获取临时URL: ${fileInfo.errMsg || '未知错误'}`)
        }
      }
      
      throw new Error('云存储文件不存在或路径错误')
    } catch (error) {
      console.error('获取云存储临时URL失败:', error)
      throw error
    }
  }
}

// 创建单例实例
const cloudService = new CloudService()

module.exports = cloudService