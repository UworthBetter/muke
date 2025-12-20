const logger = require('../../utils/logger').createPageLogger('ShareBehavior');

export default Behavior({
  data: {
    retryTimer: null, // 重试定时器
    maxRetryCount: 50 // 最大重试次数
  },
  
  created: function () {
    logger.debug('Behavior created');
  },
  
  attached: function() {
    logger.debug('Behavior attached');
    this.checkInitShare();
  },
  
  detached: function() {
    logger.debug('Behavior detached');
    // 清理定时器
    if (this.data.retryTimer) {
      clearTimeout(this.data.retryTimer);
      this.data.retryTimer = null;
    }
  },
  
  methods: {
    checkInitShare(retryCount = 0) {
      logger.debug('Checking init share');
      wx.xrScene = undefined;

      // 清理之前的定时器
      if (this.data.retryTimer) {
        clearTimeout(this.data.retryTimer);
        this.data.retryTimer = null;
      }

      // 使用组件上下文中的 scene 对象（由父组件或框架注入）
      if (!this.scene) {
        // 设置最大重试次数，避免无限重试
        if (retryCount < this.data.maxRetryCount) {
          logger.debug(`Scene not ready, retrying in 100ms (attempt ${retryCount + 1}/${this.data.maxRetryCount})`);
          this.data.retryTimer = setTimeout(() => {
            this.checkInitShare(retryCount + 1)
          }, 100);
        } else {
          logger.error('Failed to initialize: Scene object not available after maximum retries');
        }
        return;
      }
      logger.debug('Scene is ready:', this.scene);
      
      if (this.scene.ar) {
        if (this.scene.ar.ready) {
          this.initARTrackerState(this.scene);    
        } else { 
          this.scene.event.add('ar-ready', () => this.initARTrackerState(this.scene));
        }
      }

      if (!this.scene.share.supported) {
        logger.warn('Not support xr-frame share system now!');
        return;
      }

      this.sharing = false;
      wx.xrScene = this.scene;
      logger.debug('Share system initialized');
    },
    initARTrackerState(scene) {
      logger.debug('Initializing AR tracker state');
      const xrFrameSystem = wx.getXrFrameSystem();
      scene.dfs(() => {}, undefined, true, el => {
        const comp = el.getComponent(xrFrameSystem.ARTracker);
        if (comp) {
          if (typeof comp.state === 'number') {
            this.triggerEvent('arTrackerState', {state: comp.state, error: comp.errorMessage});
            el.event.add('ar-tracker-state', tracker => {
              this.triggerEvent('arTrackerState', {state: tracker.state, error: tracker.errorMessage});
            });
          }
          return true;
        }
      });
    }
  }
})