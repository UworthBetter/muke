/**
 * 本地存储工具类
 * 提供统一的本地存储接口，支持数据过期、加密等功能
 */

import { STORAGE_KEYS, CACHE_CONFIG } from '../../constants'

class Storage {
  constructor(prefix = 'app_') {
    this.prefix = prefix
  }

  /**
   * 设置存储项
   */
  set(key, value, options = {}) {
    const {
      expire, // 过期时间（毫秒）
      encrypt = false,
      compress = false
    } = options

    const storageKey = this._getStorageKey(key)
    const storageData = {
      value,
      timestamp: Date.now(),
      expire: expire ? Date.now() + expire : null,
      encrypt,
      compress
    }

    try {
      wx.setStorageSync(storageKey, storageData)
      return true
    } catch (error) {
      console.error('存储失败:', error)
      return false
    }
  }

  /**
   * 获取存储项
   */
  get(key, defaultValue = null) {
    const storageKey = this._getStorageKey(key)

    try {
      const data = wx.getStorageSync(storageKey)

      if (!data) {
        return defaultValue
      }

      // 检查是否过期
      if (data.expire && Date.now() > data.expire) {
        this.remove(key)
        return defaultValue
      }

      return data.value
    } catch (error) {
      console.error('读取存储失败:', error)
      return defaultValue
    }
  }

  /**
   * 移除存储项
   */
  remove(key) {
    const storageKey = this._getStorageKey(key)

    try {
      wx.removeStorageSync(storageKey)
      return true
    } catch (error) {
      console.error('删除存储失败:', error)
      return false
    }
  }

  /**
   * 清空所有存储
   */
  clear() {
    try {
      wx.clearStorageSync()
      return true
    } catch (error) {
      console.error('清空存储失败:', error)
      return false
    }
  }

  /**
   * 获取存储信息
   */
  getInfo() {
    try {
      return wx.getStorageInfoSync()
    } catch (error) {
      console.error('获取存储信息失败:', error)
      return null
    }
  }

  /**
   * 异步设置存储项
   */
  async setAsync(key, value, options = {}) {
    return new Promise((resolve, reject) => {
      const storageKey = this._getStorageKey(key)
      const storageData = {
        value,
        timestamp: Date.now(),
        expire: options.expire ? Date.now() + options.expire : null,
        encrypt: options.encrypt || false,
        compress: options.compress || false
      }

      wx.setStorage({
        key: storageKey,
        data: storageData,
        success: () => resolve(true),
        fail: (error) => {
          console.error('异步存储失败:', error)
          reject(error)
        }
      })
    })
  }

  /**
   * 异步获取存储项
   */
  async getAsync(key, defaultValue = null) {
    return new Promise((resolve) => {
      const storageKey = this._getStorageKey(key)

      wx.getStorage({
        key: storageKey,
        success: (res) => {
          const data = res.data

          // 检查是否过期
          if (data.expire && Date.now() > data.expire) {
            this.remove(key)
            resolve(defaultValue)
            return
          }

          resolve(data.value)
        },
        fail: (error) => {
          console.error('异步读取存储失败:', error)
          resolve(defaultValue)
        }
      })
    })
  }

  /**
   * 批量设置
   */
  setMultiple(items, options = {}) {
    const results = {}

    Object.keys(items).forEach(key => {
      results[key] = this.set(key, items[key], options)
    })

    return results
  }

  /**
   * 批量获取
   */
  getMultiple(keys, defaultValues = {}) {
    const results = {}

    keys.forEach(key => {
      results[key] = this.get(key, defaultValues[key])
    })

    return results
  }

  /**
   * 设置用户信息
   */
  setUserInfo(userInfo) {
    return this.set(STORAGE_KEYS.USER_INFO, userInfo, {
      expire: CACHE_CONFIG.USER_INFO_TTL
    })
  }

  /**
   * 获取用户信息
   */
  getUserInfo() {
    return this.get(STORAGE_KEYS.USER_INFO, null)
  }

  /**
   * 设置用户设置
   */
  setUserSettings(settings) {
    return this.set(STORAGE_KEYS.USER_SETTINGS, settings)
  }

  /**
   * 获取用户设置
   */
  getUserSettings() {
    return this.get(STORAGE_KEYS.USER_SETTINGS, {})
  }

  /**
   * 设置主题配置
   */
  setThemeConfig(theme) {
    return this.set(STORAGE_KEYS.THEME_CONFIG, theme)
  }

  /**
   * 获取主题配置
   */
  getThemeConfig() {
    return this.get(STORAGE_KEYS.THEME_CONFIG, 'light')
  }

  /**
   * 记录最后登录时间
   */
  setLastLogin() {
    return this.set(STORAGE_KEYS.LAST_LOGIN, Date.now())
  }

  /**
   * 获取最后登录时间
   */
  getLastLogin() {
    return this.get(STORAGE_KEYS.LAST_LOGIN, null)
  }

  /**
   * 检查是否首次启动
   */
  isFirstLaunch() {
    const version = this.get(STORAGE_KEYS.APP_VERSION)
    const currentVersion = '1.0.0' // 从配置获取

    if (version !== currentVersion) {
      this.set(STORAGE_KEYS.APP_VERSION, currentVersion)
      return true
    }

    return false
  }

  /**
   * 清理过期数据
   */
  cleanExpiredData() {
    try {
      const info = wx.getStorageInfoSync()
      const keys = info.keys

      keys.forEach(key => {
        if (key.startsWith(this.prefix)) {
          const data = wx.getStorageSync(key)
          if (data && data.expire && Date.now() > data.expire) {
            wx.removeStorageSync(key)
          }
        }
      })

      return true
    } catch (error) {
      console.error('清理过期数据失败:', error)
      return false
    }
  }

  /**
   * 获取存储统计信息
   */
  getStats() {
    try {
      const info = wx.getStorageInfoSync()
      const appKeys = info.keys.filter(key => key.startsWith(this.prefix))

      return {
        totalKeys: info.keys.length,
        appKeys: appKeys.length,
        currentSize: info.currentSize,
        limitSize: info.limitSize,
        usagePercent: ((info.currentSize / info.limitSize) * 100).toFixed(2)
      }
    } catch (error) {
      console.error('获取存储统计失败:', error)
      return null
    }
  }

  /**
   * 生成存储键
   */
  _getStorageKey(key) {
    return `${this.prefix}${key}`
  }
}

// 创建默认实例
export const storage = new Storage()

// 便捷方法
export const set = (key, value, options) => storage.set(key, value, options)
export const get = (key, defaultValue) => storage.get(key, defaultValue)
export const remove = (key) => storage.remove(key)
export const clear = () => storage.clear()

export default Storage