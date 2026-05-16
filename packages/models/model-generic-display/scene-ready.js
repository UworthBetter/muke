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
      var info = wx.getWindowInfo();
      var windowWidth = info.windowWidth;
      var windowHeight = info.windowHeight;

      // rpx 转 px 的比率
      var ratio = 750 / windowWidth;

      // 展示框容器偏移：margin 24rpx + border 2rpx (每侧)
      var horizontalOffset = (24 + 2) * 2 / ratio;
      var actualWidth = windowWidth - horizontalOffset;

      // 高度匹配展示框 45vh，减去 border 上下
      var borderPx = 2 * 2 / ratio;
      var viewerHeight = windowHeight * 0.45 - borderPx;

      this.setData({
        width: Math.floor(actualWidth),
        height: Math.floor(viewerHeight),
        renderWidth: Math.floor(actualWidth),
        renderHeight: Math.floor(viewerHeight),
        top: 0,
        left: 0
      });

      logger.debug('Render size set:', {
        width: Math.floor(actualWidth),
        height: Math.floor(viewerHeight)
      });
    }
  }
});