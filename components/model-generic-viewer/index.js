var sceneReadyBehavior = require('../common/share-behavior').default;

Component({
  behaviors: [sceneReadyBehavior],

  properties: {
    modelPath: {
      type: String,
      value: ''
    },
    envPath: {
      type: String,
      value: 'https://mmbizwxaminiprogram-1258344707.cos.ap-guangzhou.myqcloud.com/xr-frame/demo/env-footprint/data.json'
    },
    position: { type: String, value: '0 0 0' },
    scale: { type: String, value: '2.7 2.7 2.7' },
    rotation: { type: String, value: '0 0 0' },
    cameraPosition: { type: String, value: '0 0 3' },
    cameraClearColor: { type: String, value: '0.925 0.925 0.925 1' },
    cameraNear: { type: Number, value: 0.1 },
    cameraFar: { type: Number, value: 2000 },
    cameraFov: { type: Number, value: 60 },
    ambientLightColor: { type: String, value: '1 1 1' },
    ambientLightIntensity: { type: Number, value: 1.2 },
    mainLightRotation: { type: String, value: '40 180 0' },
    mainLightColor: { type: String, value: '1 1 1' },
    mainLightIntensity: { type: Number, value: 3 },
    fillLightRotation: { type: String, value: '40 0 0' },
    fillLightColor: { type: String, value: '0.8 0.8 0.8' },
    fillLightIntensity: { type: Number, value: 1.5 },
    backLightRotation: { type: String, value: '0 90 0' },
    backLightColor: { type: String, value: '0.6 0.6 0.6' },
    backLightIntensity: { type: Number, value: 1 },
    renderScale: { type: Number, value: 1.0 },
    antialias: { type: Boolean, value: true },
    preserveDrawingBuffer: { type: Boolean, value: true },
    fps: { type: Number, value: 60 },
    dpiScale: { type: Number, value: 1.0 },
    disableScroll: { type: Boolean, value: true },
    loadTimeout: { type: Number, value: 30000 }
  },

  data: {
    loaded: false,
    loading: false,
    error: false,
    errorMsg: '',
    progress: 0
  },

  lifetimes: {
    detached: function() {
      if (this._loadTimeoutTimer) clearTimeout(this._loadTimeoutTimer);
    }
  },

  methods: {
    handleReady: function({ detail }) {
      this.scene = detail.value;
      if (this.checkInitShare) {
        var self = this;
        setTimeout(function() { self.checkInitShare(); }, 0);
      }
      this.triggerEvent('ready', detail);
    },

    handleAssetsProgress: function({ detail }) {
      var progress = Math.round(detail.value.progress * 100);
      this.setData({ progress: progress });
      this.triggerEvent('progress', { value: { progress: progress } });
    },

    handleAssetsLoaded: function({ detail }) {
      this.setData({ loaded: true, loading: false, error: false, progress: 100 });
      if (this._loadTimeoutTimer) clearTimeout(this._loadTimeoutTimer);
      this.triggerEvent('loaded', detail);
    },

    handleAssetsError: function({ detail }) {
      var errorMsg = detail.value?.error || detail.error || '模型加载失败';
      console.error('[Viewer] assets error:', JSON.stringify(detail.value || detail));
      this.setData({ loaded: false, loading: false, error: true, errorMsg: errorMsg });
      if (this._loadTimeoutTimer) clearTimeout(this._loadTimeoutTimer);
      this.triggerEvent('error', {
        error: errorMsg,
        value: detail.value,
        modelPath: this.data.modelPath
      });
    },

    handleSceneError: function({ detail }) {
      console.error('[Viewer] scene error:', JSON.stringify(detail));
      var errorMsg = detail.error || '场景加载失败';
      this.setData({ error: true, errorMsg: errorMsg });
      this.triggerEvent('error', {
        error: errorMsg,
        value: detail,
        modelPath: this.data.modelPath
      });
    },

    handleRaf: function({ detail }) {
      this.triggerEvent('tick', detail);
    }
  }
});
