var sceneReadyBehavior = require('../../../components/common/share-behavior').default;
const logger = require('../../../utils/logger').createPageLogger('GenericSceneReadyBehavior');

module.exports = Behavior({
  behaviors: [sceneReadyBehavior],
  
  data: {
    width: 0,
    height: 0,
    top: 0,
    left: 0,
    renderWidth: 0,
    renderHeight: 0
  },

  attached: function() {
    logger.debug('Attached');
    // 初始化时设置渲染尺寸
    this._updateRenderSize();
  },

  methods: {
    _updateRenderSize: function() {
      var info = wx.getSystemInfoSync();
      var windowWidth = info.windowWidth;
      // 调整高度为窗口高度的65%，为信息区域留出空间
      var viewerHeight = info.windowHeight * 0.5;
      
      logger.debug('Window size:', windowWidth, viewerHeight);
      
      // 计算模型渲染框架的位置
      var left = 0;
      var top = 0; // 不需要偏移，使用默认位置
      
      this.setData({
        width: windowWidth,
        height: viewerHeight,
        renderWidth: windowWidth,
        renderHeight: viewerHeight,
        top: top,
        left: left
      });
      
      logger.debug('Render size set:', {
        width: windowWidth,
        height: viewerHeight,
        top: top,
        left: left
      });
    }
  }
});