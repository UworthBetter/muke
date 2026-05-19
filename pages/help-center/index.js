const logger = require('../../utils/logger').createPageLogger('帮助中心');

Page({
  data: {
    pageTitle: '帮助中心'
  },

  onLoad() {
    logger.debug('Page loaded');
  },

  onShow() {
    // 页面显示时的逻辑
  },

  // 返回上一页
  goBack() {
    wx.navigateBack({
      delta: 1,
      fail: () => {
        wx.switchTab({
          url: '/pages/profile/index'
        });
      }
    });
  },

  // 菜单项点击
  onMenuTap(e) {
    const item = e.currentTarget.dataset.item;
    wx.showToast({
      title: item.text + ' - 开发中',
      icon: 'none',
      duration: 1500
    });
  },

  onUnload() {
    // 页面卸载清理
  }
});
