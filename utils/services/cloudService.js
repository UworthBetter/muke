/**
 * 云开发服务层
 * 所有请求统一走 unified-api 云函数
 */

class CloudService {
  constructor() {
    this.initialized = false
    this.init()
  }

  async init() {
    try {
      wx.cloud.init({
        env: 'cloud1-6g9yfnola1764237',
        traceUser: true
      })
      this.initialized = true
    } catch (error) {
      console.error('云开发环境初始化失败:', error)
      this.initialized = false
    }
  }

  async callFunction(name, data = {}) {
    if (!this.initialized) {
      throw new Error('云开发环境未初始化')
    }
    const result = await wx.cloud.callFunction({ name, data })
    return result.result
  }

  // ── 藏品操作（通过 unified-api） ──────────────────────────────────

  async getCollectionById(id) {
    return await this.callFunction('unified-api', {
      action: 'getById',
      service: 'collections',
      data: { id }
    })
  }

  async getCollections(params = {}) {
    return await this.callFunction('unified-api', {
      action: 'getList',
      service: 'collections',
      data: params
    })
  }

  async searchCollections(keyword, params = {}) {
    return await this.callFunction('unified-api', {
      action: 'search',
      service: 'collections',
      data: { keyword, ...params }
    })
  }

  async getHotCollections(limit = 6) {
    return await this.callFunction('unified-api', {
      action: 'getHot',
      service: 'collections',
      data: { limit }
    })
  }

  // ── 用户操作（通过 unified-api） ──────────────────────────────────

  async toggleFavorite(collectionId) {
    return await this.callFunction('unified-api', {
      action: 'toggleFavorite',
      service: 'users',
      data: { collectionId }
    })
  }

  async getFavorites(params = {}) {
    return await this.callFunction('unified-api', {
      action: 'getFavorites',
      service: 'users',
      data: params
    })
  }

  async getUserFavorites(params = {}) {
    return await this.callFunction('unified-api', {
      action: 'getUserFavorites',
      service: 'collections',
      data: params
    })
  }

  async removeFavorite(collectionId) {
    return await this.callFunction('unified-api', {
      action: 'removeFavorite',
      service: 'collections',
      data: { collectionId }
    })
  }

  async recordView(collectionId, page = '') {
    return await this.callFunction('unified-api', {
      action: 'recordView',
      service: 'users',
      data: { collectionId, page }
    })
  }

  async getUserStats() {
    return await this.callFunction('unified-api', {
      action: 'getUserStats',
      service: 'users',
      data: {}
    })
  }

  async submitFeedback(data = {}) {
    return await this.callFunction('unified-api', {
      action: 'submitFeedback',
      service: 'community',
      data
    })
  }

  // ── 文件操作 ──────────────────────────────────────────────────────

  async uploadFile(filePath, cloudPath) {
    if (!this.initialized) throw new Error('云开发环境未初始化')
    const result = await wx.cloud.uploadFile({ cloudPath, filePath })
    return result.fileID
  }

  async getTempFileURL(cloudPaths) {
    if (!this.initialized) throw new Error('云开发环境未初始化')
    const paths = Array.isArray(cloudPaths) ? cloudPaths : [cloudPaths]
    if (paths.length === 0) return Array.isArray(cloudPaths) ? {} : null

    const result = await wx.cloud.getTempFileURL({ fileList: paths })

    if (Array.isArray(cloudPaths)) {
      const map = {}
      result.fileList.forEach(f => {
        if (f.tempFileURL) {
          map[f.fileID] = f.tempFileURL
        } else {
          console.warn('获取临时URL失败，文件可能不存在:', f.fileID, f.errCode, f.errMsg)
        }
      })
      return map
    }

    const file = result.fileList[0]
    if (file && file.tempFileURL) return file.tempFileURL
    console.error('获取临时URL失败详情:', file)
    throw new Error(`获取临时URL失败: ${file ? file.errMsg || '文件可能不存在' : '无返回结果'}`)
  }

  getDatabase() {
    if (!this.initialized) throw new Error('云开发环境未初始化')
    return wx.cloud.database()
  }

  isAvailable() {
    return this.initialized
  }
}

const cloudService = new CloudService()
module.exports = cloudService
