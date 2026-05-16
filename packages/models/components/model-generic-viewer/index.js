var sceneReadyBehavior = require('../../../../components/common/share-behavior').default;
const cloudService = require('../../../../utils/services/cloudService');
const logger = require('../../../../utils/logger').createPageLogger('ModelGenericViewer');

Component({
  behaviors: [sceneReadyBehavior],
  
  properties: {
    // 模型路径（支持云端路径）
    modelPath: {
      type: String,
      value: '/assets/model.glb',
      observer: function(newVal, oldVal) {
        if (newVal !== oldVal) {
          logger.debug('Model path changed from', oldVal, 'to', newVal);
          this._handleModelPathChange(newVal);
        }
      }
    },
    // 环境贴图路径
    envPath: {
      type: String,
      value: 'https://mmbizwxaminiprogram-1258344707.cos.ap-guangzhou.myqcloud.com/xr-frame/demo/env-footprint/data.json'
    },
    // 模型位置、缩放、旋转
    position: {
      type: String,
      value: '0 0 0'
    },
    scale: {
      type: String,
      value: '2.7 2.7 2.7',
      observer: function(newVal, oldVal) {
        logger.debug('Scale changed from', oldVal, 'to', newVal);
      }
    },
    rotation: {
      type: String,
      value: '0 0 0'
    },
    // 相机设置
    cameraPosition: {
      type: String,
      value: '0 0 3'
    },
    cameraClearColor: {
      type: String,
      value: '0.925 0.925 0.925 1'
    },
    cameraNear: {
      type: Number,
      value: 0.1
    },
    cameraFar: {
      type: Number,
      value: 2000
    },
    cameraFov: {
      type: Number,
      value: 60
    },
    // 灯光设置
    ambientLightColor: {
      type: String,
      value: '1 1 1'
    },
    ambientLightIntensity: {
      type: Number,
      value: 1.2
    },
    mainLightRotation: {
      type: String,
      value: '40 180 0'
    },
    mainLightColor: {
      type: String,
      value: '1 1 1'
    },
    mainLightIntensity: {
      type: Number,
      value: 3
    },
    fillLightRotation: {
      type: String,
      value: '40 0 0'
    },
    fillLightColor: {
      type: String,
      value: '0.8 0.8 0.8'
    },
    fillLightIntensity: {
      type: Number,
      value: 1.5
    },
    backLightRotation: {
      type: String,
      value: '0 90 0'
    },
    backLightColor: {
      type: String,
      value: '0.6 0.6 0.6'
    },
    backLightIntensity: {
      type: Number,
      value: 1
    },
    // 渲染设置
    renderScale: {
      type: Number,
      value: 1.0
    },
    antialias: {
      type: Boolean,
      value: true
    },
    preserveDrawingBuffer: {
      type: Boolean,
      value: true
    },
    fps: {
      type: Number,
      value: 60
    },
    dpiScale: {
      type: Number,
      value: 1.0
    },
    // 控制是否禁用滚动
    disableScroll: {
      type: Boolean,
      value: true
    },
    // 是否启用云端模型加载
    enableCloudLoading: {
      type: Boolean,
      value: true
    },
    // 模型加载超时时间（毫秒）
    loadTimeout: {
      type: Number,
      value: 30000
    }
  },
  
  data: {
    loaded: false,
    loading: false,
    error: false,
    errorMsg: '',
    progress: 0,
    // 云端模型状态
    cloudModelStatus: 'idle', // idle, loading, success, error
    cloudModelUrl: ''
  },
  
  lifetimes: {
    attached: function() {
      logger.debug('Component attached with properties:', this.properties);
    },
    detached: function() {
      logger.debug('Component detached');
      // 清理超时定时器
      if (this._loadTimeoutTimer) {
        clearTimeout(this._loadTimeoutTimer);
      }
    },
  },
  
  methods: {
    handleReady({detail}) {
      const xrScene = this.scene = detail.value;
      logger.debug('Scene ready', xrScene);
      
      // 确保在场景准备好后再触发share-behavior的初始化
      if (this.checkInitShare) {
        setTimeout(() => {
          this.checkInitShare();
        }, 0);
      }
      
      // 场景准备好后开始加载模型
      this._loadModel();
      
      this.triggerEvent('ready', detail);
    },
    
    handleAssetsProgress: function({detail}) {
      const progress = Math.round(detail.value.progress * 100);
      logger.debug('Assets progress', progress);
      
      this.setData({
        progress: progress
      });
      
      this.triggerEvent('progress', { value: { progress: progress } });
    },
    
    handleAssetsLoaded: function({detail}) {
      logger.debug('Assets loaded', detail.value);
      
      this.setData({
        loaded: true,
        loading: false,
        error: false,
        progress: 100
      });
      
      // 清理超时定时器
      if (this._loadTimeoutTimer) {
        clearTimeout(this._loadTimeoutTimer);
      }
      
      // 模型加载完成后，尝试获取并显示模型
      this._showModel();
      
      this.triggerEvent('loaded', detail);
    },
    
    handleAssetsError: function({detail}) {
      console.error('[ModelGenericViewer] Assets error', detail.value);
      
      this.setData({
        loaded: false,
        loading: false,
        error: true,
        errorMsg: detail.value?.error || '模型加载失败'
      });
      
      // 清理超时定时器
      if (this._loadTimeoutTimer) {
        clearTimeout(this._loadTimeoutTimer);
      }
      
      this.triggerEvent('error', detail);
    },
    
    handleSceneError: function({detail}) {
      console.error('[ModelGenericViewer] Scene error', detail);
      
      this.setData({
        error: true,
        errorMsg: detail.error || '场景加载失败'
      });
      
      this.triggerEvent('error', detail);
    },
    
    handleRaf: function({detail}) {
      this.triggerEvent('tick', detail);
    },
    
    // 处理模型路径变化
    _handleModelPathChange: function(newPath) {
      if (this.scene && this.data.loaded) {
        // 如果场景已加载，重新加载模型
        this._loadModel();
      }
    },
    
    // 加载模型
    _loadModel: function() {
      if (!this.scene) {
        logger.warn('Scene not ready, cannot load model');
        return;
      }
      
      if (this.data.loading) {
        logger.debug('Model loading in progress, skipping duplicate load');
        return;
      }
      
      this.setData({
        loading: true,
        loaded: false,
        error: false,
        progress: 0
      });
      
      // 设置加载超时
      this._loadTimeoutTimer = setTimeout(() => {
        if (this.data.loading) {
          logger.error('Model loading timeout');
          this.setData({
            loading: false,
            error: true,
            errorMsg: '模型加载超时'
          });
          this.triggerEvent('error', { value: { error: '加载超时' } });
        }
      }, this.properties.loadTimeout);
      
      // 根据是否启用云端加载选择模型路径
      const modelPath = this._getEffectiveModelPath();
      
      logger.debug('Starting model load with path:', modelPath);
    },
    
    // 获取有效的模型路径（云端或本地）
    _getEffectiveModelPath: function() {
      const { modelPath, enableCloudLoading } = this.properties;
      
      if (enableCloudLoading && this._isCloudPath(modelPath)) {
        // 如果是云端路径，尝试从云端加载
        this._loadModelFromCloud(modelPath);
        return modelPath; // 暂时返回原路径，云端加载会更新实际路径
      }
      
      return modelPath;
    },
    
    // 判断是否为云端路径
    _isCloudPath: function(path) {
      return path && (
        path.startsWith('cloud://') || 
        path.startsWith('http://') || 
        path.startsWith('https://')
      );
    },
    
    // 从云端加载模型
    async _loadModelFromCloud(cloudPath) {
      if (!cloudService.isAvailable()) {
        logger.warn('Cloud service not available, using local path');
        return;
      }
      
      try {
        this.setData({
          cloudModelStatus: 'loading'
        });
        
        let effectiveModelPath = cloudPath;
        
        // 如果是云存储路径，下载到临时文件
        if (cloudPath.startsWith('cloud://')) {
          const tempPath = await cloudService.downloadFile(cloudPath);
          effectiveModelPath = tempPath;
          
          this.setData({
            cloudModelUrl: tempPath,
            cloudModelStatus: 'success'
          });
          
          logger.debug('Model downloaded from cloud storage:', tempPath);
        } else {
          // 直接使用HTTP/HTTPS路径
          this.setData({
            cloudModelUrl: cloudPath,
            cloudModelStatus: 'success'
          });
        }
        
        // 关键修复：强制更新组件的modelPath属性
        // 使用this.properties.modelPath = effectiveModelPath 直接修改属性值
        this.properties.modelPath = effectiveModelPath;
        
        // 同时更新data中的modelPath，确保WXML能正确渲染
        this.setData({
          modelPath: effectiveModelPath
        });
        
        logger.debug('Model path updated for xr-frame:', effectiveModelPath);
        
        // 强制重新加载模型
        this._loadModel();
        
      } catch (error) {
        logger.error('Failed to load model from cloud:', error);
        this.setData({
          cloudModelStatus: 'error',
          errorMsg: '云端模型加载失败'
        });
        
        // 触发错误事件
        this.triggerEvent('error', { value: { error: '云端模型加载失败' } });
      }
    },
    
    // 显示模型的方法
    _showModel: function() {
      logger.debug('Attempting to show model');
      if (this.scene) {
        try {
          // 在xr-frame中，scene对象没有tick方法，使用正确的API
          // 模型加载完成后会自动显示，不需要手动调用API
          logger.debug('Model should be visible now');
          
          // 触发模型显示完成事件
          this.triggerEvent('modelshown', { value: { success: true } });
        } catch (e) {
          console.error('[ModelGenericViewer] Error showing model', e);
          this.triggerEvent('modelshown', { value: { success: false, error: e.message } });
        }
      } else {
        console.warn('[ModelGenericViewer] Scene not available to show model');
        this.triggerEvent('modelshown', { value: { success: false, error: '场景不可用' } });
      }
    },
    
    // 重新加载模型
    reloadModel: function() {
      logger.debug('Reloading model');
      this._loadModel();
    },
    
    // 重置模型状态
    resetModel: function() {
      this.setData({
        loaded: false,
        loading: false,
        error: false,
        progress: 0,
        cloudModelStatus: 'idle',
        cloudModelUrl: ''
      });
      
      if (this._loadTimeoutTimer) {
        clearTimeout(this._loadTimeoutTimer);
      }
    }
  }
})