/**
 * 缓存工具类
 * 提供内存缓存和持久化缓存，支持LRU策略
 */

import { storage } from './storage'
import { CACHE_KEYS, CACHE_CONFIG } from '../../constants'

class Cache {
  constructor(options = {}) {
    this.maxSize = options.maxSize || 100
    this.defaultTTL = options.defaultTTL || CACHE_CONFIG.DEFAULT_TTL
    this.memoryCache = new Map()
    this.accessOrder = new Map() // 用于LRU
    this.timers = new Map() // 定时器
  }

  /**
   * 设置缓存
   */
  set(key, value, options = {}) {
    const {
      ttl = this.defaultTTL,
      persistent = false,
      priority = 'normal'
    } = options

    const cacheItem = {
      value,
      timestamp: Date.now(),
      ttl,
      expire: Date.now() + ttl,
      persistent,
      priority
    }

    // 内存缓存
    this._setMemoryCache(key, cacheItem)

    // 持久化缓存
    if (persistent) {
      this._setPersistentCache(key, cacheItem)
    }

    // 设置过期定时器
    this._setExpireTimer(key, ttl)

    return true
  }

  /**
   * 获取缓存
   */
  get(key, defaultValue = null) {
    // 先查内存缓存
    const memoryResult = this._getMemoryCache(key)
    if (memoryResult !== null) {
      return memoryResult
    }

    // 再查持久化缓存
    const persistentResult = this._getPersistentCache(key)
    if (persistentResult !== null) {
      // 将持久化缓存加载到内存
      this.set(key, persistentResult.value, {
        ttl: persistentResult.ttl,
        persistent: true,
        priority: persistentResult.priority
      })
      return persistentResult.value
    }

    return defaultValue
  }

  /**
   * 检查缓存是否存在
   */
  has(key) {
    return this.memoryCache.has(key) || this._hasPersistentCache(key)
  }

  /**
   * 删除缓存
   */
  remove(key) {
    this._removeMemoryCache(key)
    this._removePersistentCache(key)
    this._clearExpireTimer(key)
    return true
  }

  /**
   * 清空所有缓存
   */
  clear() {
    this.memoryCache.clear()
    this.accessOrder.clear()
    this.timers.forEach(timer => clearTimeout(timer))
    this.timers.clear()

    // 清空持久化缓存
    this._clearPersistentCache()
    return true
  }

  /**
   * 获取缓存大小
   */
  size() {
    return this.memoryCache.size
  }

  /**
   * 获取缓存统计信息
   */
  getStats() {
    const now = Date.now()
    let expired = 0
    let persistent = 0

    this.memoryCache.forEach((item, key) => {
      if (item.expire < now) expired++
      if (item.persistent) persistent++
    })

    return {
      size: this.memoryCache.size,
      maxSize: this.maxSize,
      expired,
      persistent,
      memoryUsage: this._getMemoryUsage()
    }
  }

  /**
   * 清理过期缓存
   */
  cleanup() {
    const now = Date.now()
    const expiredKeys = []

    this.memoryCache.forEach((item, key) => {
      if (item.expire < now) {
        expiredKeys.push(key)
      }
    })

    expiredKeys.forEach(key => this.remove(key))
    return expiredKeys.length
  }

  /**
   * 设置热门藏品缓存
   */
  setHotCollections(collections) {
    return this.set(CACHE_KEYS.HOT_COLLECTIONS, collections, {
      ttl: CACHE_CONFIG.HOT_COLLECTIONS_TTL,
      persistent: true,
      priority: 'high'
    })
  }

  /**
   * 获取热门藏品缓存
   */
  getHotCollections() {
    return this.get(CACHE_KEYS.HOT_COLLECTIONS, [])
  }

  /**
   * 设置藏品列表缓存
   */
  setCollectionList(collections, category = 'all') {
    const key = `${CACHE_KEYS.COLLECTION_LIST}_${category}`
    return this.set(key, collections, {
      ttl: CACHE_CONFIG.COLLECTION_LIST_TTL,
      persistent: true,
      priority: 'normal'
    })
  }

  /**
   * 获取藏品列表缓存
   */
  getCollectionList(category = 'all') {
    const key = `${CACHE_KEYS.COLLECTION_LIST}_${category}`
    return this.get(key, [])
  }

  /**
   * 设置用户收藏缓存
   */
  setUserFavorites(favorites) {
    return this.set(CACHE_KEYS.FAVORITE_LIST, favorites, {
      ttl: CACHE_CONFIG.DEFAULT_TTL,
      persistent: true,
      priority: 'normal'
    })
  }

  /**
   * 获取用户收藏缓存
   */
  getUserFavorites() {
    return this.get(CACHE_KEYS.FAVORITE_LIST, [])
  }

  /**
   * 设置模型缓存
   */
  setModel(modelId, modelData) {
    const key = `${CACHE_KEYS.MODEL_CACHE}${modelId}`
    return this.set(key, modelData, {
      ttl: CACHE_CONFIG.MODEL_CACHE_TTL,
      persistent: true,
      priority: 'high'
    })
  }

  /**
   * 获取模型缓存
   */
  getModel(modelId) {
    const key = `${CACHE_KEYS.MODEL_CACHE}${modelId}`
    return this.get(key, null)
  }

  /**
   * 设置浏览历史缓存
   */
  setViewHistory(history) {
    return this.set(CACHE_KEYS.VIEW_HISTORY, history, {
      ttl: CACHE_CONFIG.DEFAULT_TTL,
      persistent: true,
      priority: 'low'
    })
  }

  /**
   * 获取浏览历史缓存
   */
  getViewHistory() {
    return this.get(CACHE_KEYS.VIEW_HISTORY, [])
  }

  // 私有方法

  /**
   * 内存缓存设置
   */
  _setMemoryCache(key, item) {
    // 检查容量限制
    if (this.memoryCache.size >= this.maxSize && !this.memoryCache.has(key)) {
      this._evictLRU()
    }

    this.memoryCache.set(key, item)
    this._updateAccessOrder(key)
  }

  /**
   * 内存缓存获取
   */
  _getMemoryCache(key) {
    const item = this.memoryCache.get(key)
    if (!item) return null

    // 检查是否过期
    if (item.expire < Date.now()) {
      this.remove(key)
      return null
    }

    this._updateAccessOrder(key)
    return item.value
  }

  /**
   * 内存缓存删除
   */
  _removeMemoryCache(key) {
    this.memoryCache.delete(key)
    this.accessOrder.delete(key)
  }

  /**
   * 持久化缓存设置
   */
  _setPersistentCache(key, item) {
    storage.set(`cache_${key}`, item, {
      expire: item.ttl
    })
  }

  /**
   * 持久化缓存获取
   */
  _getPersistentCache(key) {
    return storage.get(`cache_${key}`, null)
  }

  /**
   * 检查持久化缓存是否存在
   */
  _hasPersistentCache(key) {
    return storage.get(`cache_${key}`, null) !== null
  }

  /**
   * 删除持久化缓存
   */
  _removePersistentCache(key) {
    storage.remove(`cache_${key}`)
  }

  /**
   * 清空持久化缓存
   */
  _clearPersistentCache() {
    const info = storage.getInfo()
    if (info && info.keys) {
      info.keys.forEach(key => {
        if (key.startsWith('cache_')) {
          storage.remove(key)
        }
      })
    }
  }

  /**
   * 更新访问顺序（LRU）
   */
  _updateAccessOrder(key) {
    this.accessOrder.delete(key)
    this.accessOrder.set(key, Date.now())
  }

  /**
   * 淘汰最少使用的缓存项
   */
  _evictLRU() {
    let oldestKey = null
    let oldestTime = Date.now()

    this.accessOrder.forEach((time, key) => {
      if (time < oldestTime) {
        oldestTime = time
        oldestKey = key
      }
    })

    if (oldestKey) {
      this.remove(oldestKey)
    }
  }

  /**
   * 设置过期定时器
   */
  _setExpireTimer(key, ttl) {
    this._clearExpireTimer(key)

    const timer = setTimeout(() => {
      this.remove(key)
    }, ttl)

    this.timers.set(key, timer)
  }

  /**
   * 清除过期定时器
   */
  _clearExpireTimer(key) {
    const timer = this.timers.get(key)
    if (timer) {
      clearTimeout(timer)
      this.timers.delete(key)
    }
  }

  /**
   * 获取内存使用情况
   */
  _getMemoryUsage() {
    let totalSize = 0
    this.memoryCache.forEach(item => {
      totalSize += JSON.stringify(item).length
    })
    return `${(totalSize / 1024).toFixed(2)} KB`
  }
}

// 创建默认缓存实例
export const cache = new Cache()

// 便捷方法
export const setCache = (key, value, options) => cache.set(key, value, options)
export const getCache = (key, defaultValue) => cache.get(key, defaultValue)
export const removeCache = (key) => cache.remove(key)
export const clearCache = () => cache.clear()

export default Cache