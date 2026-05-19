/**
 * 腾讯云开发服务层 - 已启用
 * TCB API 已启用，使用云端数据模式
 */

const logger = require('../logger').createServiceLogger('TCBService')

class TCBService {
  constructor() {
    this.initialized = false
    this.envId = 'cloud1-6g9yfnola1764237' // 已启用
    this.region = 'ap-shanghai'
    // 自动进行初始化
  }

  /**
   * 初始化TCB环境 - 已启用
   */
  async init() {
    logger.info('TCB服务已启用，正在初始化云端数据模式')
    try {
      // 初始化云开发环境
      const config = require('../../config/index.js')
      this.envId = config.cloud.tcb.envId
      this.region = config.cloud.tcb.region
      
      // 初始化数据库连接
      this.db = wx.cloud.database()
      this.initialized = true
      
      logger.info('TCB环境初始化成功')
      return this.db
    } catch (error) {
      logger.error('TCB环境初始化失败:', error)
      this.initialized = false
      this.db = null
      throw error
    }
  }

  /**
   * 获取数据库实例
   */
  getDatabase() {
    if (!this.initialized) {
      throw new Error('TCB环境未初始化')
    }
    return this.db
  }

  /**
   * 调用云函数
   */
  async callFunction(name, data = {}) {
    if (!this.initialized) {
      throw new Error('TCB环境未初始化')
    }
    
    try {
      const result = await wx.cloud.callFunction({
        name: name,
        data: data
      })
      
      return result.result
    } catch (error) {
      logger.error(`调用云函数 ${name} 失败:`, error)
      throw error
    }
  }

  /**
   * 直接数据库查询 - 藏品列表
   */
  async getCollections(params = {}) {
    if (!this.initialized) {
      throw new Error('TCB环境未初始化')
    }
    
    const {
      page = 1,
      pageSize = 10,
      type = '',
      keyword = '',
      sortBy = 'createTime',
      sortOrder = 'desc'
    } = params
    
    try {
      let query = this.db.collection('collections').where({
        status: 'active'
      })
      
      // 类型筛选
      if (type && type !== 'all') {
        query = query.where({
          type: type
        })
      }
      
      // 关键词搜索
      if (keyword) {
        query = query.where({
          $or: [
            { title: this.db.RegExp({ regexp: keyword, options: 'i' }) },
            { creator: this.db.RegExp({ regexp: keyword, options: 'i' }) },
            { tags: this.db.RegExp({ regexp: keyword, options: 'i' }) }
          ]
        })
      }
      
      // 获取总数
      const countResult = await query.count()
      const total = countResult.total
      
      // 分页查询
      const result = await query
        .orderBy(sortBy, sortOrder === 'desc' ? 'desc' : 'asc')
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .get()
      
      return {
        success: true,
        data: {
          list: result.data,
          pagination: {
            page,
            pageSize,
            total,
            totalPages: Math.ceil(total / pageSize)
          }
        }
      }
    } catch (error) {
      logger.error('获取藏品列表失败:', error)
      throw error
    }
  }

  /**
   * 根据ID获取藏品详情
   */
  async getCollectionById(id) {
    if (!this.initialized) {
      throw new Error('TCB环境未初始化')
    }
    
    try {
      // 云端数据使用 _id 字段，本地数据使用 id 字段
      // 优先使用 _id 查询（云端数据），如果失败则尝试 id 字段（兼容本地数据）
      let result = await this.db.collection('collections')
        .where({ _id: id, status: 'active' })
        .get()
      
      // 如果 _id 查询失败，尝试使用 id 字段查询
      if (result.data.length === 0) {
        result = await this.db.collection('collections')
          .where({ id: id, status: 'active' })
          .get()
      }
      
      if (result.data.length === 0) {
        return {
          success: false,
          message: '藏品不存在'
        }
      }
      
      // 更新浏览量
      await this.updateViewCount(id)
      
      return {
        success: true,
        data: result.data[0]
      }
    } catch (error) {
      logger.error('获取藏品详情失败:', error)
      throw error
    }
  }

  /**
   * 更新藏品浏览量
   */
  async updateViewCount(collectionId) {
    if (!this.initialized) return
    
    try {
      await this.db.collection('collections')
        .where({ id: collectionId })
        .update({
          data: {
            viewCount: this.db.command.inc(1),
            updatedAt: this.db.serverDate()
          }
        })
    } catch (error) {
      logger.warn('更新浏览量失败:', error)
    }
  }

  /**
   * 切换收藏状态
   */
  async toggleFavorite(openid, collectionId) {
    if (!this.initialized) {
      throw new Error('TCB环境未初始化')
    }
    
    try {
      // 检查是否已收藏
      const existing = await this.db.collection('user_favorites')
        .where({
          _openid: openid,
          collectionId: collectionId
        })
        .get()
      
      if (existing.data.length > 0) {
        // 取消收藏
        await this.db.collection('user_favorites')
          .where({
            _openid: openid,
            collectionId: collectionId
          })
          .remove()
        
        // 更新藏品收藏数
        await this.db.collection('collections')
          .where({ id: collectionId })
          .update({
            data: {
              favoriteCount: this.db.command.inc(-1),
              updatedAt: this.db.serverDate()
            }
          })
        
        return {
          success: true,
          data: { isFavorite: false }
        }
      } else {
        // 添加收藏
        await this.db.collection('user_favorites').add({
          data: {
            collectionId: collectionId,
            createdAt: this.db.serverDate()
          }
        })
        
        // 更新藏品收藏数
        await this.db.collection('collections')
          .where({ id: collectionId })
          .update({
            data: {
              favoriteCount: this.db.command.inc(1),
              updatedAt: this.db.serverDate()
            }
          })
        
        return {
          success: true,
          data: { isFavorite: true }
        }
      }
    } catch (error) {
      logger.error('切换收藏状态失败:', error)
      throw error
    }
  }

  /**
   * 获取用户收藏列表
   */
  async getFavorites(openid, params = {}) {
    if (!this.initialized) {
      throw new Error('TCB环境未初始化')
    }
    
    const { page = 1, pageSize = 10 } = params
    
    try {
      // 获取用户收藏的藏品ID列表
      const favorites = await this.db.collection('user_favorites')
        .where({ _openid: openid })
        .orderBy('createdAt', 'desc')
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .get()
      
      if (favorites.data.length === 0) {
        return {
          success: true,
          data: { list: [], pagination: { page, pageSize, total: 0, totalPages: 0 } }
        }
      }
      
      // 获取藏品详情
      const collectionIds = favorites.data.map(fav => fav.collectionId)
      const collections = await this.db.collection('collections')
        .where({
          id: this.db.command.in(collectionIds),
          status: 'active'
        })
        .get()
      
      // 按收藏时间排序
      const sortedCollections = collectionIds.map(id => 
        collections.data.find(col => col.id === id)
      ).filter(col => col)
      
      return {
        success: true,
        data: {
          list: sortedCollections,
          pagination: {
            page,
            pageSize,
            total: favorites.data.length,
            totalPages: Math.ceil(favorites.data.length / pageSize)
          }
        }
      }
    } catch (error) {
      logger.error('获取收藏列表失败:', error)
      throw error
    }
  }

  /**
   * 上传文件到云存储
   */
  async uploadFile(filePath, cloudPath) {
    if (!this.initialized) {
      throw new Error('TCB环境未初始化')
    }
    
    try {
      const result = await wx.cloud.uploadFile({
        cloudPath: cloudPath,
        filePath: filePath
      })
      
      return result.fileID
    } catch (error) {
      logger.error('文件上传失败:', error)
      throw error
    }
  }

  /**
   * 检查TCB是否可用 - 已启用
   */
  isAvailable() {
    return this.initialized
  }

  /**
   * 获取环境信息
   */
  getEnvInfo() {
    return {
      envId: this.envId,
      initialized: this.initialized
    }
  }
}

// 创建单例实例
const tcbService = new TCBService()

module.exports = tcbService