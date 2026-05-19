/**
 * 云存储迁移工具
 * 用于将本地资源文件批量上传到云存储
 */

const unifiedService = require('./unifiedService')
const logger = require('./logger').createPageLogger('CloudStorageMigrator')

class CloudStorageMigrator {
  constructor() {
    this.migrationStatus = {
      totalFiles: 0,
      uploaded: 0,
      failed: 0,
      skipped: 0
    }
    this.fileMapping = new Map() // 本地路径 -> 云存储路径映射
  }

  /**
   * 扫描并迁移模型文件
   */
  async migrateModels() {
    logger.info('开始迁移模型文件到云存储')
    
    const modelFiles = this._getLocalModelFiles()
    this.migrationStatus.totalFiles = modelFiles.length
    
    logger.info(`发现 ${modelFiles.length} 个模型文件需要迁移`)
    
    for (const file of modelFiles) {
      await this._migrateSingleFile(file)
    }
    
    this._logMigrationSummary()
    return this.fileMapping
  }

  /**
   * 获取本地模型文件列表
   */
  _getLocalModelFiles() {
    return [
      {
        localPath: 'assets/models/穆桂英.glb',
        cloudPath: 'models/穆桂英.glb',
        type: '3d-model'
      },
      {
        localPath: 'assets/models/年画门神.glb',
        cloudPath: 'models/年画门神.glb',
        type: '3d-model'
      },
      {
        localPath: 'assets/models/年画娃娃.glb',
        cloudPath: 'models/年画娃娃.glb',
        type: '3d-model'
      },
      {
        localPath: 'assets/models/苏轼.glb',
        cloudPath: 'models/苏轼.glb',
        type: '3d-model'
      },
      {
        localPath: 'assets/models/武松.glb',
        cloudPath: 'models/武松.glb',
        type: '3d-model'
      },
      {
        localPath: 'assets/models/状元郎.glb',
        cloudPath: 'models/状元郎.glb',
        type: '3d-model'
      },
      {
        localPath: 'assets/models/model.glb',
        cloudPath: 'models/model.glb',
        type: '3d-model'
      },
      {
        localPath: 'assets/models/model2.glb',
        cloudPath: 'models/model2.glb',
        type: '3d-model'
      },
      {
        localPath: 'assets/models/model3.glb',
        cloudPath: 'models/model3.glb',
        type: '3d-model'
      }
    ]
  }

  /**
   * 迁移单个文件
   */
  async _migrateSingleFile(fileInfo) {
    const { localPath, cloudPath, type } = fileInfo
    
    try {
      // 检查文件是否已存在（可选，避免重复上传）
      // 这里直接上传，云存储会覆盖同名文件
      
      logger.info(`正在上传: ${localPath} -> ${cloudPath}`)
      
      const fileID = await unifiedService.uploadFile(localPath, cloudPath)
      
      this.fileMapping.set(localPath, {
        cloudPath: cloudPath,
        fileID: fileID,
        type: type,
        migratedAt: new Date().toISOString()
      })
      
      this.migrationStatus.uploaded++
      logger.info(`上传成功: ${fileID}`)
      
    } catch (error) {
      this.migrationStatus.failed++
      logger.error(`上传失败 ${localPath}:`, error)
      
      // 记录失败信息
      this.fileMapping.set(localPath, {
        error: error.message,
        type: type,
        failedAt: new Date().toISOString()
      })
    }
  }

  /**
   * 获取云存储文件临时链接
   */
  async getCloudFileUrl(cloudPath) {
    try {
      // 使用云存储API获取临时链接
      const result = await wx.cloud.getTempFileURL({
        fileList: [`cloud://${this._getEnvId()}/${cloudPath}`]
      })
      
      if (result.fileList && result.fileList.length > 0) {
        return result.fileList[0].tempFileURL
      }
      
      throw new Error('获取临时链接失败')
    } catch (error) {
      logger.error(`获取云存储链接失败 ${cloudPath}:`, error)
      throw error
    }
  }

  /**
   * 获取文件映射信息
   */
  getFileMapping() {
    return Array.from(this.fileMapping.entries()).reduce((obj, [key, value]) => {
      obj[key] = value
      return obj
    }, {})
  }

  /**
   * 获取迁移状态
   */
  getMigrationStatus() {
    return { ...this.migrationStatus }
  }

  /**
   * 获取云环境ID
   */
  _getEnvId() {
    try {
      const config = require('../config/index.js')
      return config.cloud.tcb.envId
    } catch (error) {
      return 'cloud1-6g9yfnola1764237' // 默认环境ID
    }
  }

  /**
   * 记录迁移摘要
   */
  _logMigrationSummary() {
    const { totalFiles, uploaded, failed, skipped } = this.migrationStatus
    
    logger.info('云存储迁移完成', {
      total: totalFiles,
      uploaded: uploaded,
      failed: failed,
      skipped: skipped,
      successRate: totalFiles > 0 ? ((uploaded / totalFiles) * 100).toFixed(1) + '%' : '0%'
    })
    
    if (failed > 0) {
      logger.warn(`有 ${failed} 个文件迁移失败，请检查日志`)
    }
  }

  /**
   * 导出文件映射表（用于代码更新）
   */
  exportMappingTable() {
    const mapping = this.getFileMapping()
    const successfulMappings = Object.entries(mapping)
      .filter(([_, info]) => info.fileID)
      .reduce((obj, [localPath, info]) => {
        obj[localPath] = {
          cloudPath: info.cloudPath,
          fileID: info.fileID,
          type: info.type
        }
        return obj
      }, {})
    
    return successfulMappings
  }
}

// 创建单例实例
const cloudStorageMigrator = new CloudStorageMigrator()

module.exports = cloudStorageMigrator