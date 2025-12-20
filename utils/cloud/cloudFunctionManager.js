/**
 * 云函数版本管理器
 * 提供云函数版本控制、部署、回滚等功能
 */

import { CLOUD_FUNCTIONS } from '../../constants'
import { logger } from '../core/logger'
import { storage } from '../core/storage'

class CloudFunctionManager {
  constructor() {
    this.currentVersions = new Map()
    this.versionHistory = new Map()
    this.deploymentQueue = []
    this.log = logger.createServiceLogger('CloudFunctionManager')
  }

  /**
   * 初始化云函数管理器
   */
  async initialize() {
    this.log.info('初始化云函数管理器')

    // 加载版本信息
    await this._loadVersionInfo()

    // 检查云函数状态
    await this._checkCloudFunctionsStatus()

    this.log.info('云函数管理器初始化完成')
  }

  /**
   * 注册云函数
   */
  registerFunction(functionName, config = {}) {
    const functionConfig = {
      name: functionName,
      version: '1.0.0',
      description: '',
      timeout: 30,
      memorySize: 256,
      runtime: 'Nodejs16.13',
      environment: 'production',
      dependencies: [],
      ...config
    }

    this.currentVersions.set(functionName, functionConfig)
    this.log.info(`注册云函数: ${functionName} v${functionConfig.version}`)

    return functionConfig
  }

  /**
   * 获取云函数配置
   */
  getFunctionConfig(functionName) {
    return this.currentVersions.get(functionName) || null
  }

  /**
   * 更新云函数配置
   */
  updateFunctionConfig(functionName, updates) {
    const currentConfig = this.currentVersions.get(functionName)
    if (!currentConfig) {
      throw new Error(`云函数 ${functionName} 未注册`)
    }

    const newConfig = { ...currentConfig, ...updates }

    // 如果是版本更新，保存到历史记录
    if (updates.version && updates.version !== currentConfig.version) {
      this._saveVersionHistory(functionName, currentConfig)
    }

    this.currentVersions.set(functionName, newConfig)
    this.log.info(`更新云函数配置: ${functionName}`, updates)

    return newConfig
  }

  /**
   * 部署云函数
   */
  async deployFunction(functionName, options = {}) {
    const {
      force = false,
      backup = true,
      timeout = 60000 // 60秒超时
    } = options

    const config = this.getFunctionConfig(functionName)
    if (!config) {
      throw new Error(`云函数 ${functionName} 未注册`)
    }

    this.log.info(`开始部署云函数: ${functionName} v${config.version}`)

    try {
      // 检查是否需要备份
      if (backup) {
        await this._backupFunction(functionName)
      }

      // 执行部署
      const deployResult = await this._executeDeployment(functionName, config, timeout)

      // 更新部署状态
      this._updateDeploymentStatus(functionName, 'deployed', deployResult)

      this.log.info(`云函数部署成功: ${functionName}`, deployResult)

      return {
        success: true,
        functionName,
        version: config.version,
        deployTime: new Date().toISOString(),
        ...deployResult
      }

    } catch (error) {
      this.log.error(`云函数部署失败: ${functionName}`, error)

      // 如果部署失败且开启了备份，尝试回滚
      if (backup) {
        this.log.info(`尝试回滚云函数: ${functionName}`)
        await this.rollbackFunction(functionName)
      }

      throw error
    }
  }

  /**
   * 回滚云函数
   */
  async rollbackFunction(functionName, targetVersion = null) {
    this.log.info(`回滚云函数: ${functionName} 到版本 ${targetVersion || '上一个'}`)

    try {
      const history = this.versionHistory.get(functionName) || []
      const targetVersionConfig = targetVersion
        ? history.find(v => v.version === targetVersion)
        : history[history.length - 1]

      if (!targetVersionConfig) {
        throw new Error(`未找到目标版本: ${targetVersion}`)
      }

      // 备份当前版本
      await this._backupFunction(functionName)

      // 部署目标版本
      const deployResult = await this._executeDeployment(functionName, targetVersionConfig)

      // 更新当前配置
      this.currentVersions.set(functionName, targetVersionConfig)

      this.log.info(`云函数回滚成功: ${functionName} v${targetVersionConfig.version}`)

      return {
        success: true,
        functionName,
        previousVersion: this.currentVersions.get(functionName)?.version,
        currentVersion: targetVersionConfig.version,
        rollbackTime: new Date().toISOString(),
        ...deployResult
      }

    } catch (error) {
      this.log.error(`云函数回滚失败: ${functionName}`, error)
      throw error
    }
  }

  /**
   * 批量部署云函数
   */
  async deployMultipleFunctions(functionNames, options = {}) {
    const {
      parallel = true,
      continueOnError = false
    } = options

    this.log.info(`批量部署云函数: ${functionNames.join(', ')}`)

    const results = []

    if (parallel) {
      // 并行部署
      const promises = functionNames.map(name =>
        this.deployFunction(name, options).catch(error => ({
          success: false,
          functionName: name,
          error: error.message
        }))
      )

      const deployResults = await Promise.all(promises)
      results.push(...deployResults)
    } else {
      // 串行部署
      for (const name of functionNames) {
        try {
          const result = await this.deployFunction(name, options)
          results.push(result)
        } catch (error) {
          const errorResult = {
            success: false,
            functionName: name,
            error: error.message
          }
          results.push(errorResult)

          if (!continueOnError) {
            break
          }
        }
      }
    }

    const successCount = results.filter(r => r.success).length
    this.log.info(`批量部署完成: ${successCount}/${functionNames.length} 成功`)

    return {
      results,
      summary: {
        total: functionNames.length,
        success: successCount,
        failed: functionNames.length - successCount
      }
    }
  }

  /**
   * 获取云函数状态
   */
  async getFunctionStatus(functionName) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'get-function-status',
        data: { functionName }
      })

      return result.result
    } catch (error) {
      this.log.warn(`获取云函数状态失败: ${functionName}`, error)
      return {
        functionName,
        status: 'unknown',
        error: error.message
      }
    }
  }

  /**
   * 获取所有云函数状态
   */
  async getAllFunctionsStatus() {
    const functionNames = Array.from(this.currentVersions.keys())
    const statusPromises = functionNames.map(name =>
      this.getFunctionStatus(name).catch(error => ({
        functionName: name,
        status: 'error',
        error: error.message
      }))
    )

    const statuses = await Promise.all(statusPromises)

    return {
      functions: statuses,
      summary: {
        total: functionNames.length,
        active: statuses.filter(s => s.status === 'active').length,
        inactive: statuses.filter(s => s.status === 'inactive').length,
        error: statuses.filter(s => s.status === 'error').length,
        unknown: statuses.filter(s => s.status === 'unknown').length
      }
    }
  }

  /**
   * 删除云函数
   */
  async deleteFunction(functionName, options = {}) {
    const { backup = true } = options

    this.log.info(`删除云函数: ${functionName}`)

    try {
      // 备份
      if (backup) {
        await this._backupFunction(functionName)
      }

      // 删除云函数
      await wx.cloud.callFunction({
        name: 'delete-function',
        data: { functionName }
      })

      // 清理本地记录
      this.currentVersions.delete(functionName)
      this.versionHistory.delete(functionName)

      this.log.info(`云函数删除成功: ${functionName}`)

      return { success: true, functionName }

    } catch (error) {
      this.log.error(`云函数删除失败: ${functionName}`, error)
      throw error
    }
  }

  /**
   * 获取版本历史
   */
  getVersionHistory(functionName) {
    return this.versionHistory.get(functionName) || []
  }

  /**
   * 清理旧版本
   */
  async cleanupOldVersions(functionName, keepCount = 5) {
    const history = this.versionHistory.get(functionName) || []
    if (history.length <= keepCount) {
      return { cleanup: false, reason: 'No old versions to clean' }
    }

    const versionsToDelete = history.slice(0, -keepCount)

    this.log.info(`清理云函数旧版本: ${functionName}, 删除 ${versionsToDelete.length} 个版本`)

    for (const version of versionsToDelete) {
      try {
        await wx.cloud.callFunction({
          name: 'delete-function-version',
          data: {
            functionName,
            version: version.version
          }
        })
      } catch (error) {
        this.log.warn(`删除版本失败: ${functionName} v${version.version}`, error)
      }
    }

    // 更新历史记录
    const remainingVersions = history.slice(-keepCount)
    this.versionHistory.set(functionName, remainingVersions)

    return {
      cleanup: true,
      deletedVersions: versionsToDelete.map(v => v.version),
      remainingVersions: remainingVersions.map(v => v.version)
    }
  }

  // 私有方法

  /**
   * 加载版本信息
   */
  async _loadVersionInfo() {
    try {
      const versionData = storage.get('cloud_function_versions', {})
      const historyData = storage.get('cloud_function_history', {})

      Object.keys(versionData).forEach(name => {
        this.currentVersions.set(name, versionData[name])
      })

      Object.keys(historyData).forEach(name => {
        this.versionHistory.set(name, historyData[name])
      })

      this.log.debug('加载版本信息完成')
    } catch (error) {
      this.log.warn('加载版本信息失败:', error)
    }
  }

  /**
   * 检查云函数状态
   */
  async _checkCloudFunctionsStatus() {
    const functionNames = Array.from(this.currentVersions.keys())

    for (const name of functionNames) {
      try {
        const status = await this.getFunctionStatus(name)
        this.log.debug(`云函数状态: ${name} - ${status.status}`)
      } catch (error) {
        this.log.warn(`检查云函数状态失败: ${name}`, error)
      }
    }
  }

  /**
   * 保存版本历史
   */
  _saveVersionHistory(functionName, config) {
    if (!this.versionHistory.has(functionName)) {
      this.versionHistory.set(functionName, [])
    }

    const history = this.versionHistory.get(functionName)
    const historyEntry = {
      ...config,
      deployTime: new Date().toISOString(),
      rollbackTime: null
    }

    history.push(historyEntry)

    // 限制历史记录数量
    if (history.length > 10) {
      history.shift()
    }

    // 保存到本地存储
    storage.set('cloud_function_history', Object.fromEntries(this.versionHistory))
  }

  /**
   * 备份云函数
   */
  async _backupFunction(functionName) {
    const config = this.currentVersions.get(functionName)
    if (!config) return

    const backupKey = `cloud_function_backup_${functionName}_${Date.now()}`
    storage.set(backupKey, config)

    this.log.debug(`备份云函数: ${functionName}`)
  }

  /**
   * 执行部署
   */
  async _executeDeployment(functionName, config, timeout) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('部署超时'))
      }, timeout)

      wx.cloud.callFunction({
        name: 'deploy-function',
        data: {
          functionName,
          config
        },
        success: (res) => {
          clearTimeout(timer)
          resolve(res.result)
        },
        fail: (error) => {
          clearTimeout(timer)
          reject(error)
        }
      })
    })
  }

  /**
   * 更新部署状态
   */
  _updateDeploymentStatus(functionName, status, result) {
    const config = this.currentVersions.get(functionName)
    if (config) {
      config.deploymentStatus = status
      config.lastDeployTime = new Date().toISOString()
      config.lastDeployResult = result
    }

    // 保存到本地存储
    storage.set('cloud_function_versions', Object.fromEntries(this.currentVersions))
  }
}

// 创建全局云函数管理器实例
export const cloudFunctionManager = new CloudFunctionManager()

// 初始化预定义的云函数
Object.values(CLOUD_FUNCTIONS).forEach(functionName => {
  cloudFunctionManager.registerFunction(functionName, {
    description: `${functionName} 云函数`,
    timeout: 30,
    memorySize: 256
  })
})

export default cloudFunctionManager