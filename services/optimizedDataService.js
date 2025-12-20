/**
 * 优化的数据服务
 * 使用优化的云管理器进行高效数据处理和缓存管理
 */

const optimizedCloudManager = require('../utils/optimizedCloudManager')
const logger = require('../utils/logger').createServiceLogger('OptimizedDataService')

class OptimizedDataService {
  constructor() {
    this.initialized = false
    this.pendingRequests = new Map()
  }

  /**
   * 初始化服务
   */
  async init() {
    if (this.initialized) return
    
    try {
      logger.info('正在初始化优化的数据服务...')
      await optimizedCloudManager.initCloudService()
      this.initialized = true
      logger.info('优化的数据服务初始化成功')
    } catch (error) {
      logger.error('优化的数据服务初始化失败', error)
      throw error
    }
  }

  /**
   * 获取艺术藏品列表（优化版）
   */
  async getCollections(options = {}) {
    await this.init()
    
    const {
      page = 1,
      pageSize = 20,
      category = null,
      sortBy = 'createTime',
      sortOrder = 'desc',
      useCache = true
    } = options

    try {
      const query = {}
      if (category) {
        query.category = category
      }

      return await optimizedCloudManager.queryWithCache('collections', query, {
        useCache,
        projection: {
          _id: 1,
          title: 1,
          description: 1,
          imageUrl: 1,
          category: 1,
          price: 1,
          likes: 1,
          views: 1,
          createTime: 1,
          updateTime: 1
        },
        orderBy: { field: sortBy, order: sortOrder },
        limit: pageSize,
        offset: (page - 1) * pageSize
      })
    } catch (error) {
      logger.error('获取藏品列表失败', error)
      throw error
    }
  }

  /**
   * 获取用户收藏列表（优化版）
   */
  async getUserFavorites(userId, options = {}) {
    await this.init()
    
    const {
      page = 1,
      pageSize = 20,
      useCache = true
    } = options

    try {
      const query = { userId }
      
      return await optimizedCloudManager.queryWithCache('user_favorites', query, {
        useCache,
        projection: {
          _id: 1,
          userId: 1,
          collectionId: 1,
          createTime: 1
        },
        orderBy: { field: 'createTime', order: 'desc' },
        limit: pageSize,
        offset: (page - 1) * pageSize
      })
    } catch (error) {
      logger.error('获取用户收藏失败', error)
      throw error
    }
  }

  /**
   * 获取收藏的藏品详情（批量优化）
   */
  async getFavoriteCollections(userId, options = {}) {
    await this.init()
    
    const {
      page = 1,
      pageSize = 20,
      useCache = true
    } = options

    try {
      // 首先获取收藏列表
      const favorites = await this.getUserFavorites(userId, { page, pageSize, useCache })
      
      if (!favorites || favorites.length === 0) {
        return []
      }

      // 提取收藏的藏品ID
      const collectionIds = favorites.map(fav => fav.collectionId)
      
      // 批量查询藏品详情
      const collections = await optimizedCloudManager.queryWithCache('collections', 
        { _id: { $in: collectionIds } },
        {
          useCache,
          projection: {
            _id: 1,
            title: 1,
            description: 1,
            imageUrl: 1,
            category: 1,
            price: 1,
            likes: 1,
            views: 1,
            createTime: 1,
            updateTime: 1
          },
          orderBy: { field: 'createTime', order: 'desc' }
        }
      )

      // 合并收藏时间和藏品信息
      return favorites.map(favorite => {
        const collection = collections.find(c => c._id === favorite.collectionId)
        return collection ? {
          ...collection,
          favoriteTime: favorite.createTime
        } : null
      }).filter(item => item !== null)
      
    } catch (error) {
      logger.error('获取收藏的藏品详情失败', error)
      throw error
    }
  }

  /**
   * 添加用户收藏（优化版）
   */
  async addFavorite(userId, collectionId) {
    await this.init()

    try {
      const db = optimizedCloudManager.getDB()
      
      // 使用事务确保数据一致性
      const transaction = await db.startTransaction()
      
      try {
        // 添加收藏记录
        await transaction.collection('user_favorites').add({
          data: {
            userId,
            collectionId,
            createTime: new Date()
          }
        })

        // 更新藏品的收藏数
        await transaction.collection('collections').doc(collectionId).update({
          data: {
            $inc: {
              likes: 1
            }
          }
        })

        await transaction.commit()
        
        // 清除相关缓存
        optimizedCloudManager.clearCache('user_favorites')
        optimizedCloudManager.clearCache('collections')
        
        logger.info('添加收藏成功', { userId, collectionId })
        return { success: true }
        
      } catch (error) {
        await transaction.rollback()
        throw error
      }
    } catch (error) {
      logger.error('添加收藏失败', error)
      throw error
    }
  }

  /**
   * 取消用户收藏（优化版）
   */
  async removeFavorite(userId, collectionId) {
    await this.init()

    try {
      const db = optimizedCloudManager.getDB()
      
      // 使用事务确保数据一致性
      const transaction = await db.startTransaction()
      
      try {
        // 删除收藏记录
        await transaction.collection('user_favorites').where({
          userId,
          collectionId
        }).remove()

        // 更新藏品的收藏数
        await transaction.collection('collections').doc(collectionId).update({
          data: {
            $inc: {
              likes: -1
            }
          }
        })

        await transaction.commit()
        
        // 清除相关缓存
        optimizedCloudManager.clearCache('user_favorites')
        optimizedCloudManager.clearCache('collections')
        
        logger.info('取消收藏成功', { userId, collectionId })
        return { success: true }
        
      } catch (error) {
        await transaction.rollback()
        throw error
      }
    } catch (error) {
      logger.error('取消收藏失败', error)
      throw error
    }
  }

  /**
   * 批量获取藏品详情（优化版）
   */
  async getBatchCollectionDetails(collectionIds, options = {}) {
    await this.init()
    
    const { useCache = true } = options

    try {
      if (!collectionIds || collectionIds.length === 0) {
        return []
      }

      return await optimizedCloudManager.queryWithCache('collections',
        { _id: { $in: collectionIds } },
        {
          useCache,
          projection: {
            _id: 1,
            title: 1,
            description: 1,
            imageUrl: 1,
            category: 1,
            price: 1,
            likes: 1,
            views: 1,
            createTime: 1,
            updateTime: 1,
            model3D: 1,
            artist: 1,
            tags: 1
          }
        }
      )
    } catch (error) {
      logger.error('批量获取藏品详情失败', error)
      throw error
    }
  }

  /**
   * 记录用户行为（优化版）
   */
  async recordUserAction(userId, action, data = {}) {
    await this.init()

    try {
      // 使用云函数记录用户行为，减少数据库直接操作
      const result = await optimizedCloudManager.callFunction('user-v3', {
        action: 'recordAction',
        userId,
        actionType: action,
        actionData: data,
        timestamp: new Date().toISOString()
      })

      logger.info('用户行为记录成功', { userId, action, result })
      return result
      
    } catch (error) {
      logger.error('记录用户行为失败', error)
      // 不抛出错误，避免影响主流程
      return { success: false, error: error.message }
    }
  }

  /**
   * 获取云服务状态
   */
  getServiceStatus() {
    return {
      initialized: this.initialized,
      cloudStatus: optimizedCloudManager.getCloudStatus()
    }
  }

  /**
   * 重置服务连接
   */
  async resetService() {
    try {
      logger.info('正在重置数据服务...')
      this.initialized = false
      await optimizedCloudManager.resetCloudConnection()
      await this.init()
      logger.info('数据服务重置成功')
      return { success: true }
    } catch (error) {
      logger.error('数据服务重置失败', error)
      throw error
    }
  }
}

// 导出单例实例
const optimizedDataService = new OptimizedDataService()
module.exports = optimizedDataService