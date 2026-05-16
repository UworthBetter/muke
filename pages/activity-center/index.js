const logger = require('../../utils/logger').createPageLogger('ActivityCenterPage');

Page({
  data: {
    userInfo: {
      name: '艺术收藏家',
      level: 'VIP会员',
      points: 1280,
      avatar: '/assets/avatar.png'
    }
  },

  onLoad(options) {
    logger.debug('Activity center page loaded');
  },

  onShow() {
    // 页面显示时刷新用户信息
    this._refreshUserInfo();
  },

  /**
   * 刷新用户信息
   */
  _refreshUserInfo() {
    // 模拟从服务器获取最新用户信息
    setTimeout(() => {
      const updatedPoints = Math.floor(Math.random() * 200) + 1280;
      this.setData({
        'userInfo.points': updatedPoints
      });
      logger.debug('User info refreshed', { points: updatedPoints });
    }, 1000);
  },

  /**
   * 跳转到积分商城
   */
  goToPointsMall() {
    logger.debug('Navigating to points mall');
    wx.showModal({
      title: '积分商城',
      content: '积分兑换活动即将开放，可先通过每日签到累计积分。',
      showCancel: false
    });
  },

  /**
   * 跳转到福利抽奖
   */
  goToLuckyDraw() {
    logger.debug('Navigating to lucky draw');
    wx.showModal({
      title: '福利抽奖',
      content: '抽奖活动正在筹备中，开放后将通过活动中心通知。',
      showCancel: false
    });
  },

  /**
   * 跳转到每日签到
   */
  goToDailyCheckin() {
    logger.debug('Navigating to daily checkin');
    this._handleDailyCheckin();
  },

  /**
   * 处理每日签到
   */
  _handleDailyCheckin() {
    const today = new Date().toDateString();
    const lastCheckin = wx.getStorageSync('lastCheckinDate');
    
    if (lastCheckin === today) {
      wx.showToast({
        title: '今日已签到',
        icon: 'success'
      });
      return;
    }

    // 模拟签到奖励
    const rewardPoints = Math.floor(Math.random() * 50) + 10;
    const newPoints = this.data.userInfo.points + rewardPoints;
    
    this.setData({
      'userInfo.points': newPoints
    });
    
    wx.setStorageSync('lastCheckinDate', today);
    
    wx.showModal({
      title: '签到成功',
      content: `获得 ${rewardPoints} 积分！当前积分：${newPoints}`,
      showCancel: false,
      success: () => {
        logger.debug('Daily checkin completed', { rewardPoints, newPoints });
      }
    });
  },

  /**
   * 跳转到任务中心
   */
  goToTaskCenter() {
    logger.debug('Navigating to task center');
    wx.showModal({
      title: '任务中心',
      content: '每日签到已开放，更多任务会随活动批次更新。',
      showCancel: false
    });
  },

  /**
   * 跳转到新人福利
   */
  goToNewbieBenefits() {
    logger.debug('Navigating to newbie benefits');
    wx.showModal({
      title: '新人专属福利',
      content: '注册即送1000积分+专属藏品大礼包！',
      showCancel: false
    });
  },

  /**
   * 跳转到限时活动
   */
  goToLimitedTimeEvents() {
    logger.debug('Navigating to limited time events');
    wx.showModal({
      title: '限时活动',
      content: '双倍积分周正在进行中！完成任务积分翻倍！',
      showCancel: false
    });
  },

  /**
   * 返回首页
   */
  goBack() {
    logger.debug('Navigating back to home page');
    wx.navigateBack({
      delta: 1,
      success: function(res) {
        logger.debug('Navigation back success', res);
      },
      fail: function(err) {
        logger.error('Navigation back failed:', err);
        // 如果返回失败，直接跳转到首页
        wx.switchTab({
          url: '/pages/index/index',
          fail: function() {
            wx.showToast({
              title: '返回失败',
              icon: 'error'
            });
          }
        });
      }
    });
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: '活动中心 - 精彩福利等你来拿',
      desc: '积分商城、福利抽奖、每日签到，福利不断！',
      path: '/pages/activity-center/index'
    };
  }
});
