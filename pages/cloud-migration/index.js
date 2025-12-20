// 云存储迁移页面
// 在微信小程序环境中执行云存储迁移

const cloudStorageMigrator = require('../../utils/cloudStorageMigrator')
const logger = require('../../utils/logger').createPageLogger('CloudMigrationPage')

Page({
  data: {
    migrationStatus: {
      totalFiles: 0,
      uploaded: 0,
      failed: 0,
      skipped: 0,
      progress: 0
    },
    successRate: 0,
    isMigrating: false,
    migrationComplete: false,
    migrationResult: null,
    fileMapping: {}
  },

  onLoad() {
    logger.info('云存储迁移页面加载')
    this._checkCurrentStatus()
  },

  /**
   * 检查当前迁移状态
   */
  async _checkCurrentStatus() {
    try {
      const status = cloudStorageMigrator.getMigrationStatus()
      const mapping = cloudStorageMigrator.getFileMapping()
      
      // 计算成功率
      const successRate = status.totalFiles > 0 
        ? ((status.uploaded / status.totalFiles) * 100).toFixed(1)
        : 0
      
      this.setData({
        migrationStatus: status,
        successRate: successRate,
        fileMapping: mapping
      })
      
      logger.info('当前迁移状态:', status)
    } catch (error) {
      logger.error('检查迁移状态失败:', error)
    }
  },

  /**
   * 开始迁移
   */
  async startMigration() {
    if (this.data.isMigrating) {
      wx.showToast({
        title: '迁移正在进行中',
        icon: 'none'
      })
      return
    }

    this.setData({
      isMigrating: true,
      migrationComplete: false
    })

    wx.showLoading({
      title: '开始迁移...',
      mask: true
    })

    try {
      logger.info('开始执行云存储迁移')
      
      const result = await cloudStorageMigrator.migrateModels()
      
      // 更新状态显示
      this._checkCurrentStatus()
      
      this.setData({
        migrationComplete: true,
        migrationResult: result,
        isMigrating: false
      })

      wx.hideLoading()
      
      if (result.success) {
        wx.showModal({
          title: '迁移完成',
          content: `成功上传 ${result.status.uploaded} 个文件，失败 ${result.status.failed} 个文件`,
          showCancel: false,
          confirmText: '确定'
        })
      } else {
        wx.showModal({
          title: '迁移失败',
          content: result.error || '未知错误',
          showCancel: false,
          confirmText: '确定'
        })
      }

      logger.info('云存储迁移完成', result)

    } catch (error) {
      logger.error('迁移执行异常:', error)
      
      this.setData({
        isMigrating: false,
        migrationComplete: true,
        migrationResult: {
          success: false,
          error: error.message
        }
      })

      wx.hideLoading()
      
      wx.showModal({
        title: '迁移异常',
        content: error.message || '未知错误',
        showCancel: false,
        confirmText: '确定'
      })
    }
  },

  /**
   * 查看文件映射
   */
  viewFileMapping() {
    const mapping = cloudStorageMigrator.exportMappingTable()
    
    let content = '文件映射关系:\n\n'
    Object.entries(mapping).forEach(([localPath, info]) => {
      content += `📄 ${localPath}\n`
      content += `   ↳ 云存储: ${info.cloudPath}\n`
      content += `   ↳ 文件ID: ${info.fileID}\n\n`
    })

    if (Object.keys(mapping).length === 0) {
      content = '暂无文件映射关系，请先执行迁移'
    }

    wx.showModal({
      title: '文件映射表',
      content: content,
      showCancel: false,
      confirmText: '确定'
    })
  },

  /**
   * 复制使用示例
   */
  copyUsageExample() {
    const example = `
// 使用云存储模型示例
const modelUrl = await cloudDataManager.getModelUrl('穆桂英')

// 或者直接使用云存储路径
const cloudPath = 'cloud://cloud1-6g9yfnola1764237/models/穆桂英.glb'
    `.trim()

    wx.setClipboardData({
      data: example,
      success: () => {
        wx.showToast({
          title: '示例已复制',
          icon: 'success'
        })
      }
    })
  },

  /**
   * 返回首页
   */
  goBack() {
    wx.navigateBack()
  },

  /**
   * 分享页面
   */
  onShareAppMessage() {
    return {
      title: '云存储迁移工具',
      path: '/pages/cloud-migration/index'
    }
  }
})