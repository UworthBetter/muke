/**
 * 藏品API服务
 * 封装藏品相关的所有API调用
 */

const cloudService = require('../cloud/index.js')
const logger = require('../../../utils/logger').createPageLogger('CollectionAPI')

class CollectionAPI {
  /**
   * 获取藏品列表（瀑布流）
   */
  static async getPaginatedCollections(page = 1, pageSize = 12, filters = {}) {
    try {
      const result = await cloudService.getCollections({
        page,
        pageSize,
        ...filters
      })

      if (!result.success) {
        throw new Error(result.error || '获取藏品列表失败')
      }

      return result.data
    } catch (error) {
      logger.error('获取藏品列表失败:', error)
      throw error
    }
  }

  /**
   * 获取热门藏品
   */
  static async getHotCollections(limit = 6) {
    try {
      const result = await cloudService.getHotCollections(limit)

      if (!result.success) {
        throw new Error(result.error || '获取热门藏品失败')
      }

      return result.data
    } catch (error) {
      logger.error('获取热门藏品失败:', error)
      throw error
    }
  }

  /**
   * 搜索藏品
   */
  static async searchCollections(keyword, page = 1, pageSize = 12) {
    try {
      const result = await cloudService.searchCollections(keyword, {
        page,
        pageSize
      })

      if (!result.success) {
        throw new Error(result.error || '搜索藏品失败')
      }

      return result.data
    } catch (error) {
      logger.error('搜索藏品失败:', error)
      throw error
    }
  }

  /**
   * 获取藏品详情
   */
  static async getCollectionDetail(id) {
    try {
      const result = await cloudService.getCollectionById(id)

      if (!result.success) {
        throw new Error(result.error || '获取藏品详情失败')
      }

      return result.data
    } catch (error) {
      logger.error('获取藏品详情失败:', error)
      throw error
    }
  }

  /**
   * 格式化藏品数据
   */
  static formatCollectionData(rawData, tempFileMap = {}) {
    // 处理图片路径：将云存储路径转换为可访问的URL
    let imageUrl = rawData.previewPath || '/assets/collections/default-preview.jpg'
    
    // 如果是云存储路径，转换为临时URL或静态托管URL
    if (imageUrl.startsWith('cloud://')) {
      // 优先使用临时URL
      if (tempFileMap[imageUrl]) {
        imageUrl = tempFileMap[imageUrl]
      } else {
        // 备用方案：转换为静态托管URL
        imageUrl = this.convertCloudPathToStaticUrl(imageUrl) || imageUrl
      }
    }
    
    // 云端数据字段映射
    return {
      id: rawData._id || rawData.id,
      type: rawData.type || '3d',
      title: rawData.name || rawData.title,
      creator: rawData.creator || '云端数据',
      image: imageUrl,
      priceLabel: '特色藏品',
      priceValue: rawData.price ? `¥ ${rawData.price}` : '免费',
      modelPath: rawData.modelPath,
      description: rawData.description || '云端3D模型藏品',
      author: rawData.author || rawData.creator || '云端数据',
      tags: rawData.tags || ['3D', '云端'],
      createTime: rawData.createTime || new Date().toISOString(),
      fileSize: rawData.fileSize || '未知大小',
      likes: rawData.likes || 0,
      views: rawData.views || 0,
      stock: rawData.stock || 0
    }
  }

  /**
   * 将云存储路径转换为静态托管访问URL
   */
  static convertCloudPathToStaticUrl(cloudPath) {
    try {
      if (!cloudPath || !cloudPath.startsWith('cloud://')) {
        return null
      }

      // 解析云存储路径格式：cloud://envId.bucket/path/to/file
      const pathRegex = /^cloud:\/\/([^/]+)\/(.+)$/
      const match = cloudPath.match(pathRegex)

      if (!match) {
        return null
      }

      const [, envIdBucket, filePath] = match
      const config = require('../../../config/index.js')
      const staticDomain = config.cloud.storage.domain

      // 构建静态托管访问URL
      const staticUrl = `https://${staticDomain}/${filePath}`
      return staticUrl
    } catch (error) {
      logger.error('云存储路径转换失败:', error)
      return null
    }
  }

  /**
   * 批量获取云存储文件的临时URL
   */
  static async batchGetTempFileURL(collections) {
    try {
      // 提取所有云存储路径
      const cloudFilePaths = collections
        .filter(item => item.previewPath && item.previewPath.startsWith('cloud://'))
        .map(item => item.previewPath)

      if (cloudFilePaths.length === 0) {
        return {}
      }

      const tempFileMap = await cloudService.getTempFileURL(cloudFilePaths)
      return tempFileMap
    } catch (error) {
      logger.error('批量获取云存储文件临时URL失败:', error)
      return {}
    }
  }
}

module.exports = CollectionAPI