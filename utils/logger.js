/**
 * 简单的日志工具
 */

class Logger {
  constructor(pageName) {
    this.pageName = pageName || 'Unknown'
  }

  isDebugEnabled() {
    try {
      return Boolean(wx && wx.getStorageSync && wx.getStorageSync('enableDebugLog'))
    } catch (error) {
      return false
    }
  }

  info(message, ...args) {
    if (this.isDebugEnabled()) {
      console.log(`[${this.pageName}] ${message}`, ...args)
    }
  }

  warn(message, ...args) {
    if (this.isDebugEnabled()) {
      console.warn(`[${this.pageName}] ${message}`, ...args)
    }
  }

  error(message, ...args) {
    console.error(`[${this.pageName}] ${message}`, ...args)
  }

  debug(message, ...args) {
    if (this.isDebugEnabled()) {
      console.debug(`[${this.pageName}] ${message}`, ...args)
    }
  }
}

class LoggerFactory {
  static createPageLogger(pageName) {
    return new Logger(pageName)
  }

  static createServiceLogger(serviceName) {
    return new Logger(serviceName)
  }
}

module.exports = {
  Logger,
  createPageLogger: LoggerFactory.createPageLogger,
  createServiceLogger: LoggerFactory.createServiceLogger
}
