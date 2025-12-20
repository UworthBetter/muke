/**
 * 统一页面顶部导航组件
 * 提供一致的顶部导航体验，支持响应式布局
 */

Component({
  properties: {
    // 页面标题
    title: {
      type: String,
      value: ''
    },
    // 页面副标题（可选）
    subtitle: {
      type: String,
      value: ''
    },
    // 背景颜色（可选）
    backgroundColor: {
      type: String,
      value: '#667eea'
    },
    // 文字颜色（可选）
    textColor: {
      type: String,
      value: 'white'
    }
  },

  data: {
    // 状态栏高度
    statusBarHeight: 44
  },

  lifetimes: {
    attached() {
      // 获取系统状态栏高度
      this._getStatusBarHeight();
    }
  },

  methods: {
    /**
     * 获取状态栏高度
     */
    _getStatusBarHeight() {
      try {
        const systemInfo = wx.getSystemInfoSync();
        this.setData({
          statusBarHeight: systemInfo.statusBarHeight || 44
        });
      } catch (error) {
        console.warn('获取状态栏高度失败:', error);
      }
    },

    /**
     * 左侧按钮点击事件（由父组件处理）
     */
    onLeftTap() {
      this.triggerEvent('lefttap');
    },

    /**
     * 右侧按钮点击事件（由父组件处理）
     */
    onRightTap() {
      this.triggerEvent('righttap');
    }
  }
});