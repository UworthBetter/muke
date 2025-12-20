/**
 * 网络请求工具类
 * 提供统一的网络请求接口，支持重试、超时、缓存等功能
 */

import { ERROR_CODES, STATUS } from '../../constants'
import { cache } from './cache'
import { logger } from './logger'

class Network {
  constructor(options = {}) {
    this.config = {
      baseURL: '',
      timeout: 10000,
      maxRetries: 3,
      retryDelay: 1000,
      enableCache: true,
      enableRetry: true,
      ...options
    }
    this.requestQueue = new Map()
    this.log = logger.createServiceLogger('Network')
  }

  /**
   * 发起请求
   */
  async request(url, options = {}) {
    const {
      method = 'GET',
      data = null,
      header = {},
      cache: enableCache = this.config.enableCache,
      retry: enableRetry = this.config.enableRetry,
      timeout = this.config.timeout,
      cacheKey = null,
      cacheTTL = 300000 // 5分钟
    } = options

    const fullUrl = this.config.baseURL + url
    const requestId = this._generateRequestId(method, fullUrl, data)

    // 检查缓存
    if (method === 'GET' && enableCache) {
      const cachedData = this._getCachedData(cacheKey || requestId, cacheTTL)
      if (cachedData !== null) {
        this.log.debug('使用缓存数据', { url, cacheKey })
        return { data: cachedData, fromCache: true }
      }
    }

    // 检查重复请求
    if (this.requestQueue.has(requestId)) {
      this.log.debug('等待现有请求完成', { url, requestId })
      return this.requestQueue.get(requestId)
    }

    const requestPromise = this._executeRequest(
      fullUrl,
      method,
      data,
      header,
      timeout,
      enableRetry
    )

    this.requestQueue.set(requestId, requestPromise)

    try {
      const result = await requestPromise

      // 缓存GET请求结果
      if (method === 'GET' && enableCache && result.success) {
        this._setCachedData(cacheKey || requestId, result.data, cacheTTL)
      }

      return result
    } finally {
      this.requestQueue.delete(requestId)
    }
  }

  /**
   * GET请求
   */
  async get(url, params = {}, options = {}) {
    const queryString = this._buildQueryString(params)
    const fullUrl = queryString ? `${url}?${queryString}` : url

    return this.request(fullUrl, {
      method: 'GET',
      ...options
    })
  }

  /**
   * POST请求
   */
  async post(url, data = {}, options = {}) {
    return this.request(url, {
      method: 'POST',
      data,
      ...options
    })
  }

  /**
   * PUT请求
   */
  async put(url, data = {}, options = {}) {
    return this.request(url, {
      method: 'PUT',
      data,
      ...options
    })
  }

  /**
   * DELETE请求
   */
  async delete(url, options = {}) {
    return this.request(url, {
      method: 'DELETE',
      ...options
    })
  }

  /**
   * 上传文件
   */
  async upload(filePath, cloudPath, options = {}) {
    const {
      onProgress = null,
      timeout = 60000,
      enableRetry = true
    } = options

    this.log.info('开始上传文件', { filePath, cloudPath })

    let lastError = null
    const startTime = Date.now()

    for (let attempt = 1; attempt <= (enableRetry ? this.config.maxRetries : 1); attempt++) {
      try {
        const result = await this._executeUpload(
          filePath,
          cloudPath,
          onProgress,
          timeout
        )

        const duration = Date.now() - startTime
        this.log.performance('文件上传', startTime, Date.now(), {
          filePath,
          cloudPath,
          fileSize: result.fileSize || 'unknown',
          attempt
        })

        return {
          success: true,
          fileID: result.fileID,
          statusCode: result.statusCode,
          duration
        }
      } catch (error) {
        lastError = error
        this.log.warn(`上传失败，第${attempt}次尝试`, { error: error.message })

        if (attempt < (enableRetry ? this.config.maxRetries : 1)) {
          await this._delay(this.config.retryDelay * attempt)
        }
      }
    }

    this.log.error('文件上传最终失败', lastError, { filePath, cloudPath })
    throw this._createError(ERROR_CODES.NETWORK_ERROR, '文件上传失败', lastError)
  }

  /**
   * 下载文件
   */
  async download(fileID, options = {}) {
    const {
      timeout = 60000,
      enableRetry = true
    } = options

    this.log.info('开始下载文件', { fileID })

    let lastError = null
    const startTime = Date.now()

    for (let attempt = 1; attempt <= (enableRetry ? this.config.maxRetries : 1); attempt++) {
      try {
        const result = await this._executeDownload(fileID, timeout)

        const duration = Date.now() - startTime
        this.log.performance('文件下载', startTime, Date.now(), {
          fileID,
          tempFilePath: result.tempFilePath,
          attempt
        })

        return {
          success: true,
          tempFilePath: result.tempFilePath,
          statusCode: result.statusCode,
          duration
        }
      } catch (error) {
        lastError = error
        this.log.warn(`下载失败，第${attempt}次尝试`, { error: error.message })

        if (attempt < (enableRetry ? this.config.maxRetries : 1)) {
          await this._delay(this.config.retryDelay * attempt)
        }
      }
    }

    this.log.error('文件下载最终失败', lastError, { fileID })
    throw this._createError(ERROR_CODES.NETWORK_ERROR, '文件下载失败', lastError)
  }

  /**
   * 执行实际请求
   */
  async _executeRequest(url, method, data, header, timeout, enableRetry) {
    let lastError = null
    const startTime = Date.now()

    for (let attempt = 1; attempt <= (enableRetry ? this.config.maxRetries : 1); attempt++) {
      try {
        this.log.debug(`发起请求，第${attempt}次尝试`, {
          method,
          url,
          attempt
        })

        const result = await this._makeRequest({
          url,
          method,
          data,
          header,
          timeout
        })

        const duration = Date.now() - startTime
        this.log.performance(`${method} ${url}`, startTime, Date.now(), {
          statusCode: result.statusCode,
          attempt
        })

        // 检查HTTP状态码
        if (result.statusCode >= 200 && result.statusCode < 300) {
          return {
            success: true,
            data: result.data,
            statusCode: result.statusCode,
            header: result.header,
            duration
          }
        } else {
          throw new Error(`HTTP ${result.statusCode}: ${result.data?.message || '请求失败'}`)
        }
      } catch (error) {
        lastError = error
        this.log.warn(`请求失败，第${attempt}次尝试`, {
          method,
          url,
          error: error.message,
          attempt
        })

        if (attempt < (enableRetry ? this.config.maxRetries : 1)) {
          await this._delay(this.config.retryDelay * attempt)
        }
      }
    }

    this.log.error('请求最终失败', lastError, { method, url })
    throw this._createError(ERROR_CODES.NETWORK_ERROR, '网络请求失败', lastError)
  }

  /**
   * 发起微信小程序请求
   */
  _makeRequest(options) {
    return new Promise((resolve, reject) => {
      wx.request({
        ...options,
        success: resolve,
        fail: reject
      })
    })
  }

  /**
   * 执行文件上传
   */
  _executeUpload(filePath, cloudPath, onProgress, timeout) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('上传超时'))
      }, timeout)

      wx.cloud.uploadFile({
        cloudPath,
        filePath,
        success: (res) => {
          clearTimeout(timer)
          resolve(res)
        },
        fail: (error) => {
          clearTimeout(timer)
          reject(error)
        }
      })

      if (onProgress) {
        // 微信小程序暂不支持上传进度回调
        // 这里可以添加自定义实现
      }
    })
  }

  /**
   * 执行文件下载
   */
  _executeDownload(fileID, timeout) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('下载超时'))
      }, timeout)

      wx.cloud.downloadFile({
        fileID,
        success: (res) => {
          clearTimeout(timer)
          resolve(res)
        },
        fail: (error) => {
          clearTimeout(timer)
          reject(error)
        }
      })
    })
  }

  /**
   * 获取缓存数据
   */
  _getCachedData(key, ttl) {
    return cache.get(key, null)
  }

  /**
   * 设置缓存数据
   */
  _setCachedData(key, data, ttl) {
    cache.set(key, data, { ttl })
  }

  /**
   * 构建查询字符串
   */
  _buildQueryString(params) {
    const query = Object.keys(params)
      .filter(key => params[key] !== undefined && params[key] !== null)
      .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
      .join('&')
    return query
  }

  /**
   * 生成请求ID
   */
  _generateRequestId(method, url, data) {
    const dataString = data ? JSON.stringify(data) : ''
    return `${method}_${url}_${dataString}`
  }

  /**
   * 延迟函数
   */
  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * 创建标准错误对象
   */
  _createError(code, message, originalError) {
    const error = new Error(message)
    error.code = code
    error.originalError = originalError
    return error
  }

  /**
   * 取消所有请求
   */
  cancelAllRequests() {
    this.requestQueue.clear()
    this.log.info('已取消所有待处理请求')
  }

  /**
   * 获取网络状态
   */
  async getNetworkType() {
    return new Promise((resolve) => {
      wx.getNetworkType({
        success: (res) => resolve(res.networkType),
        fail: () => resolve('unknown')
      })
    })
  }

  /**
   * 检查网络连接
   */
  async isNetworkAvailable() {
    const networkType = await this.getNetworkType()
    return networkType !== 'none' && networkType !== 'unknown'
  }
}

// 创建默认网络实例
export const network = new Network()

// 便捷方法
export const request = (url, options) => network.request(url, options)
export const get = (url, params, options) => network.get(url, params, options)
export const post = (url, data, options) => network.post(url, data, options)
export const put = (url, data, options) => network.put(url, data, options)
export const del = (url, options) => network.delete(url, options)
export const upload = (filePath, cloudPath, options) => network.upload(filePath, cloudPath, options)
export const download = (fileID, options) => network.download(fileID, options)

export default Network