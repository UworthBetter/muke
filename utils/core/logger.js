/**
 * 增强版日志工具类
 * 支持多级别日志、云端日志、性能监控等功能
 */

import { DEBUG_CONFIG } from '../../constants/app'
import { ERROR_CODES } from '../../constants'

class Logger {
  constructor(prefix = '', config = {}) {
    this.prefix = prefix
    this.config = {
      enableConsole: true,
      enableCloudLog: false,
      enablePerformanceLog: false,
      ...config
    }
    this.logs = [] // 本地日志缓存
    this.maxLogs = 1000 // 最大日志条数
  }

  /**
   * 创建页面日志记录器
   */
  static createPageLogger(pageName) {
    return new Logger(`[PAGE:${pageName}]`, {
      enablePerformanceLog: true
    })
  }

  /**
   * 创建服务日志记录器
   */
  static createServiceLogger(serviceName) {
    return new Logger(`[SERVICE:${serviceName}]`, {
      enableCloudLog: true
    })
  }

  /**
   * 创建组件日志记录器
   */
  static createComponentLogger(componentName) {
    return new Logger(`[COMPONENT:${componentName}]`)
  }

  /**
   * 基础日志方法
   */
  _log(level, message, data = null, error = null) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      level,
      prefix: this.prefix,
      message,
      data,
      error: error ? {
        message: error.message,
        stack: error.stack,
        code: error.code
      } : null
    }

    // 控制台输出
    if (this.config.enableConsole || DEBUG_CONFIG.ENABLE_LOGGING) {
      this._consoleLog(logEntry)
    }

    // 本地存储
    this._storeLog(logEntry)

    // 云端日志
    if (this.config.enableCloudLog) {
      this._cloudLog(logEntry)
    }

    return logEntry
  }

  /**
   * 控制台日志输出
   */
  _consoleLog(logEntry) {
    const { timestamp, level, prefix, message, data, error } = logEntry
    const formattedMessage = `${timestamp} ${level} ${prefix} ${message}`

    switch (level) {
      case 'DEBUG':
        console.debug(formattedMessage, data || '')
        break
      case 'INFO':
        console.info(formattedMessage, data || '')
        break
      case 'WARN':
        console.warn(formattedMessage, data || '')
        break
      case 'ERROR':
        console.error(formattedMessage, data || '', error || '')
        break
      default:
        console.log(formattedMessage, data || '')
    }
  }

  /**
   * 本地日志存储
   */
  _storeLog(logEntry) {
    this.logs.push(logEntry)

    // 限制日志数量
    if (this.logs.length > this.maxLogs) {
      this.logs.shift()
    }

    // 存储到本地缓存
    try {
      const logsKey = `app_logs_${this.prefix.replace(/[\[\]:]/g, '')}`
      wx.setStorageSync(logsKey, this.logs.slice(-100)) // 只保留最近100条
    } catch (e) {
      console.warn('日志存储失败:', e)
    }
  }

  /**
   * 云端日志上传
   */
  async _cloudLog(logEntry) {
    try {
      // 这里可以集成云函数上报日志
      // await wx.cloud.callFunction({
      //   name: 'log-reporter',
      //   data: { log: logEntry }
      // })
    } catch (e) {
      console.warn('云端日志上报失败:', e)
    }
  }

  /**
   * 调试日志
   */
  debug(message, data) {
    return this._log('DEBUG', message, data)
  }

  /**
   * 信息日志
   */
  info(message, data) {
    return this._log('INFO', message, data)
  }

  /**
   * 警告日志
   */
  warn(message, data) {
    return this._log('WARN', message, data)
  }

  /**
   * 错误日志
   */
  error(message, error, data) {
    return this._log('ERROR', message, data, error)
  }

  /**
   * 性能日志
   */
  performance(operation, startTime, endTime, data) {
    if (!this.config.enablePerformanceLog) return

    const duration = endTime - startTime
    return this._log('PERF', `${operation} 耗时: ${duration}ms`, {
      operation,
      duration,
      startTime,
      endTime,
      ...data
    })
  }

  /**
   * 用户行为日志
   */
  userAction(action, data) {
    return this._log('USER', `用户操作: ${action}`, data)
  }

  /**
   * API调用日志
   */
  apiCall(method, url, params, result, duration) {
    return this._log('API', `${method} ${url}`, {
      method,
      url,
      params,
      result: result ? 'success' : 'failed',
      duration
    })
  }

  /**
   * 云存储操作日志
   */
  cloudStorage(action, filePath, result) {
    return this.info(`云存储${action}: ${filePath}`, {
      action,
      filePath,
      result
    })
  }

  /**
   * 迁移日志
   */
  migration(message, data) {
    return this._log('MIGRATION', message, data)
  }

  /**
   * 记录迁移进度
   */
  migrationProgress(current, total, filePath) {
    const percent = ((current / total) * 100).toFixed(1)
    return this.migration(`进度: ${current}/${total} (${percent}%)`, {
      current,
      total,
      percent,
      filePath
    })
  }

  /**
   * 获取本地日志
   */
  getLogs(level = null, limit = 50) {
    let logs = [...this.logs]

    if (level) {
      logs = logs.filter(log => log.level === level)
    }

    return logs.slice(-limit)
  }

  /**
   * 清除本地日志
   */
  clearLogs() {
    this.logs = []
    try {
      const logsKey = `app_logs_${this.prefix.replace(/[\[\]:]/g, '')}`
      wx.removeStorageSync(logsKey)
    } catch (e) {
      console.warn('清除日志失败:', e)
    }
  }

  /**
   * 导出日志
   */
  exportLogs() {
    return {
      prefix: this.prefix,
      logs: this.logs,
      exportTime: new Date().toISOString()
    }
  }
}

// 创建默认日志实例
export const defaultLogger = new Logger('[APP]')

// 便捷方法
export const log = {
  debug: (message, data) => defaultLogger.debug(message, data),
  info: (message, data) => defaultLogger.info(message, data),
  warn: (message, data) => defaultLogger.warn(message, data),
  error: (message, error, data) => defaultLogger.error(message, error, data),
  performance: (operation, startTime, endTime, data) =>
    defaultLogger.performance(operation, startTime, endTime, data),
  userAction: (action, data) => defaultLogger.userAction(action, data),
  apiCall: (method, url, params, result, duration) =>
    defaultLogger.apiCall(method, url, params, result, duration)
}

export default Logger