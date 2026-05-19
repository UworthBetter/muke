const logger = require('../../utils/logger').createPageLogger('ActivityCenterPage');
const userAuth = require('../../utils/userAuth');

Page({
  data: {
    userInfo: {
      name: '加载中...',
      level: '',
      points: 0,
      avatar: '/assets/temp/avatar1.png'
    },
    isLoading: true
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
  async _refreshUserInfo() {
    try {
      this.setData({ isLoading: true });
      
      // 从云函数获取用户信息
      const user = await userAuth.getCurrentUser();
      
      if (user) {
        this.setData({
          'userInfo.name': user.nickName || '艺术收藏家',
          'userInfo.level': user.userLevel || '普通会员',
          'userInfo.points': user.points || 0,
          'userInfo.avatar': user.avatarUrl || '/assets/temp/avatar1.png',
          isLoading: false
        });
        logger.debug('User info refreshed from cloud', { points: user.points });
      }
    } catch (error) {
      logger.error('Failed to refresh user info:', error);
      this.setData({ isLoading: false });
    }
  },

  /**
   * 跳转到积分商城
   */
  goToPointsMall() {
    logger.debug('Navigating to points mall');
    wx.navigateTo({
      url: '/pages/points-mall/index'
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
  async _handleDailyCheckin() {
    try {
      const user = await userAuth.getCurrentUser();
      if (!user) {
        wx.showToast({ title: '请先登录', icon: 'error' });
        return;
      }
      
      // 检查今日是否已签到
      const today = new Date().toDateString();
      const lastCheckin = wx.getStorageSync('lastCheckinDate');
      
      if (lastCheckin === today) {
        wx.showToast({
          title: '今日已签到',
          icon: 'success'
        });
        return;
      }
      
      // 调用云函数进行签到
      const result = await wx.cloud.callFunction({
        name: 'user-auth',
        data: {
          action: 'recordAction',
          actionType: 'daily_checkin',
          extraData: { date: today }
        }
      });
      
      if (result.result && result.result.success) {
        const rewardPoints = result.result.data.rewardPoints || 10;
        const newPoints = (user.points || 0) + rewardPoints;
        
        // 更新本地状态
        this.setData({
          'userInfo.points': newPoints
        });
        
        // 更新本地存储
        wx.setStorageSync('lastCheckinDate', today);
        
        wx.showModal({
          title: '签到成功',
          content: `获得 ${rewardPoints} 积分！当前积分：${newPoints}`,
          showCancel: false,
          success: () => {
            logger.debug('Daily checkin completed', { rewardPoints, newPoints });
          }
        });
      } else {
        wx.showToast({ title: '签到失败', icon: 'error' });
      }
    } catch (error) {
      logger.error('Daily checkin failed:', error);
      wx.showToast({ title: '签到失败', icon: 'error' });
    }
  },

  /**
   * 跳转到任务中心
   */
  goToTaskCenter() {
    logger.debug('Navigating to task center');
    wx.navigateTo({
      url: '/pages/task-center/index'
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