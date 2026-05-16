/**
 * Compatibility cloud manager used by the performance and favorites modules.
 *
 * The canonical collection API now lives under src/services, but these modules
 * still need direct database access for favorites and diagnostics.
 */

const config = require('../config/index.js')
const logger = require('./logger').createServiceLogger('OptimizedCloudManager')

class OptimizedCloudManager {
  constructor() {
    this.initialized = false
    this.db = null
    this.cache = new Map()
    this.cacheTimeout = config.performance.cache.ttl
  }

  isWxCloudAvailable() {
    return typeof wx !== 'undefined' && wx.cloud
  }

  async initCloudService() {
    if (this.initialized) return true

    if (!this.isWxCloudAvailable()) {
      throw new Error('云开发SDK未加载')
    }

    wx.cloud.init({
      env: config.cloud.tcb.envId,
      traceUser: config.cloud.tcb.traceUser
    })

    this.db = wx.cloud.database()
    this.initialized = true
    logger.info('云服务初始化成功')
    return true
  }

  getDB() {
    if (!this.initialized || !this.db) {
      throw new Error('云服务未初始化')
    }
    return this.db
  }

  getCloudStatus() {
    return {
      initialized: this.initialized,
      available: this.isWxCloudAvailable(),
      cacheSize: this.cache.size,
      envId: config.cloud.tcb.envId
    }
  }

  async resetCloudConnection() {
    this.initialized = false
    this.db = null
    this.clearCache()
    return this.initCloudService()
  }

  clearCache(pattern = null) {
    if (!pattern) {
      this.cache.clear()
      return
    }

    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key)
      }
    }
  }

  async callFunction(name, data = {}) {
    await this.initCloudService()

    const result = await wx.cloud.callFunction({ name, data })
    return result.result
  }

  async queryWithCache(collectionName, query = {}, options = {}) {
    await this.initCloudService()

    const {
      useCache = true,
      projection = null,
      orderBy = null,
      limit = null,
      offset = 0
    } = options

    const cacheKey = `${collectionName}:${JSON.stringify({ query, projection, orderBy, limit, offset })}`
    if (useCache && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey)
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data
      }
    }

    let dbQuery = this.db.collection(collectionName).where(this.normalizeQuery(query))

    if (projection) {
      dbQuery = dbQuery.field(projection)
    }

    if (orderBy && orderBy.field) {
      dbQuery = dbQuery.orderBy(orderBy.field, orderBy.order || 'desc')
    }

    if (offset) {
      dbQuery = dbQuery.skip(offset)
    }

    if (limit) {
      dbQuery = dbQuery.limit(limit)
    }

    const result = await dbQuery.get()
    const data = result.data || []

    if (useCache) {
      this.cache.set(cacheKey, {
        data,
        timestamp: Date.now()
      })
    }

    return data
  }

  normalizeQuery(query) {
    const normalized = {}
    const command = this.db && this.db.command

    Object.keys(query || {}).forEach((key) => {
      const value = query[key]
      if (value && value.$in && command && command.in) {
        normalized[key] = command.in(value.$in)
      } else {
        normalized[key] = value
      }
    })

    return normalized
  }

  async batchQuery(queries = []) {
    const results = await Promise.all(
      queries.map((item) => this.queryWithCache(item.collectionName, item.query || {}, item.options || {}))
    )

    return results
  }
}

module.exports = new OptimizedCloudManager()
