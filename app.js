// app.js
const cloudService = require('./src/services/cloud/index.js')
const logger = require('./utils/logger').createPageLogger('App')

// 小程序环境兼容性处理
let config = null
try {
  config = require('./config/index.js')
} catch (error) {
  // 如果配置文件加载失败，使用默认配置
  config = {
    cloud: {
      tcb: {
        envId: 'cloud1-6g9yfnola1764237',
        region: 'ap-shanghai',
        traceUser: true
      }
    }
  }
}

App({
  onLaunch(options) {
    logger.info('小程序启动', options)

    // 首次启动隐私协议弹窗（微信审核硬性要求）
    this._checkPrivacyAgreement()

    // 启用云服务 - 连接TCB
    this._initCloudEnvironment()

    // 检查更新
    this._checkForUpdates()
  },
  
  onShow(options) {
    logger.info('小程序显示', options)
  },
  
  onHide() {
    logger.info('小程序隐藏')
  },
  
  onError(error) {
    logger.error('小程序发生错误:', error)
  },
  
  /**
   * 初始化云开发环境 - 使用统一的云服务
   */
  async _initCloudEnvironment() {
    try {
      logger.info('正在初始化云服务...')
      
      // 使用统一的云服务初始化
      await cloudService.init()
      
      // 验证云服务状态
      if (!cloudService.initialized) {
        throw new Error('云服务连接失败')
      }
      
      logger.info('云服务初始化成功')
      this.globalData.isCloudAvailable = true
      this.globalData.cloudService = cloudService
      this.globalData.config = config
      
      // 预加载关键数据
      this._preloadCriticalData()
      
    } catch (error) {
      logger.error('云服务初始化失败，使用本地模式', error)
      this.globalData.isCloudAvailable = false
      this.globalData.cloudService = null
      this.globalData.config = config
    }
  },
  
  /**
   * 预加载关键数据（提高性能）
   */
  async _preloadCriticalData() {
    try {
      logger.info('开始预加载关键数据...')

      // 预加载藏品数据
      const collectionAPI = require('./src/services/api/collection.js')
      const result = await collectionAPI.getPaginatedCollections(1, 10)

      // 预加载前几个3D模型文件到本地缓存
      if (result && result.list) {
        const modelCache = require('./utils/modelCache')
        const config = require('./config/index.js')
        let preloadCount = 0

        for (const item of result.list) {
          if (!item.modelPath || preloadCount >= 3) break
          let url = ''
          if (item.modelPath.startsWith('cloud://')) {
            url = config.resolveCloudModelUrl(item.modelPath)
          } else if (/^https?:\/\//i.test(item.modelPath)) {
            url = item.modelPath
          }
          if (url) {
            modelCache.preloadModel(url)
            preloadCount++
          }
        }
        logger.info(`已预加载 ${preloadCount} 个模型文件`)
      }

      logger.info('关键数据预加载完成')

    } catch (error) {
      logger.error('关键数据预加载失败', error)
    }
  },
  
  /**
   * 检查小程序更新
   */
  _checkForUpdates() {
    if (wx.canIUse('getUpdateManager')) {
      const updateManager = wx.getUpdateManager()
      
      updateManager.onCheckForUpdate((res) => {
        if (res.hasUpdate) {
          logger.info('检测到新版本')
        }
      })
      
      updateManager.onUpdateReady(() => {
        wx.showModal({
          title: '更新提示',
          content: '新版本已经准备好，是否重启应用？',
          success: (res) => {
            if (res.confirm) {
              updateManager.applyUpdate()
            }
          }
        })
      })
      
      updateManager.onUpdateFailed(() => {
        logger.error('新版本下载失败')
      })
    }
  },
  
  /**
   * 隐私协议检查 — 微信审核硬性要求
   */
  _checkPrivacyAgreement() {
    if (wx.getPrivacySetting) {
      wx.getPrivacySetting({
        success: (res) => {
          if (res.needAuthorization) {
            this.globalData.privacyContractName = res.privacyContractName
          }
        }
      })
    }
  },

  /**
   * 处理隐私协议同意回调（在隐私弹窗按钮上调用）
   */
  handleAgreePrivacyAuthorization() {
    this.globalData.privacyAuthorized = true
  },

  /**
   * 全局数据
   */
  globalData: {
    privacyAuthorized: true,
    privacyContractName: '',
    userInfo: null,
    systemInfo: null,
    isCloudAvailable: false,
    cloudService: null,
    config: config
  }
})
