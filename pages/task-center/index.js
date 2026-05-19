const logger = require('../../utils/logger').createPageLogger('TaskCenterPage');
const userAuth = require('../../utils/userAuth');

Page({
  data: {
    pointsBalance: 0,
    currentCategory: 'all',
    completedTasks: 0,
    totalTasks: 0,
    progressPercent: 0,
    totalReward: 0,
    taskList: []
  },

  onLoad(options) {
    logger.debug('Task center page loaded');
    this._loadTaskData();
  },

  onShow() {
    // 页面显示时刷新积分余额
    this._refreshPointsBalance();
  },

  /**
   * 刷新积分余额
   */
  async _refreshPointsBalance() {
    try {
      const user = await userAuth.getCurrentUser();
      if (user) {
        this.setData({
          pointsBalance: user.points || 0
        });
        logger.debug('Points balance refreshed', { points: user.points });
      }
    } catch (error) {
      logger.error('Failed to refresh points balance:', error);
    }
  },

  /**
   * 加载任务数据
   */
  async _loadTaskData() {
    try {
      // 模拟任务数据 - 实际应从云函数获取
      const mockTasks = [
        {
          id: 1,
          name: '每日签到',
          description: '连续签到7天可获得额外奖励',
          icon: '📅',
          points: 10,
          completed: false,
          claimed: false,
          progress: true,
          progressPercent: 14,
          progressText: '1/7天',
          url: '/pages/activity-center/index',
          category: 'daily'
        },
        {
          id: 2,
          name: '浏览藏品',
          description: '浏览3个不同藏品详情页',
          icon: '👀',
          points: 20,
          completed: false,
          claimed: false,
          progress: true,
          progressPercent: 33,
          progressText: '1/3个',
          url: '/pages/index/index',
          category: 'daily'
        },
        {
          id: 3,
          name: '分享给好友',
          description: '将任意藏品分享给微信好友',
          icon: '📤',
          points: 30,
          completed: false,
          claimed: false,
          progress: false,
          url: '',
          category: 'daily'
        },
        {
          id: 4,
          name: '完善个人资料',
          description: '填写昵称和头像',
          icon: '👤',
          points: 50,
          completed: true,
          claimed: false,
          progress: false,
          url: '',
          category: 'growth'
        },
        {
          id: 5,
          name: '邀请好友注册',
          description: '成功邀请1位好友注册',
          icon: '👥',
          points: 100,
          completed: false,
          claimed: false,
          progress: true,
          progressPercent: 0,
          progressText: '0/1人',
          url: '/pages/invite-friends/index',
          category: 'activity'
        },
        {
          id: 6,
          name: '参与限时活动',
          description: '完成任意限时活动任务',
          icon: '⏰',
          points: 200,
          completed: false,
          claimed: false,
          progress: false,
          url: '',
          category: 'activity'
        }
      ];

      // 计算进度
      const completedTasks = mockTasks.filter(task => task.completed).length;
      const totalTasks = mockTasks.length;
      const progressPercent = totalTasks > 0 ? (completedTasks / totalTasks * 100) : 0;
      const totalReward = mockTasks.reduce((sum, task) => sum + task.points, 0);

      this.setData({
        taskList: mockTasks,
        completedTasks,
        totalTasks,
        progressPercent,
        totalReward
      });
      logger.debug('Task data loaded', { count: mockTasks.length });
    } catch (error) {
      logger.error('Failed to load task data:', error);
    }
  },

  /**
   * 切换分类
   */
  switchCategory(e) {
    const category = e.currentTarget.dataset.category;
    this.setData({
      currentCategory: category
    });
    logger.debug('Category switched', { category });
  },

  /**
   * 领取奖励
   */
  async claimReward(e) {
    const taskId = e.currentTarget.dataset.id;
    const task = this.data.taskList.find(item => item.id === taskId);
    
    if (!task) {
      wx.showToast({ title: '任务不存在', icon: 'error' });
      return;
    }

    try {
      // 调用云函数领取奖励
      const result = await wx.cloud.callFunction({
        name: 'user-auth',
        data: {
          action: 'recordAction',
          actionType: 'claim_task_reward',
          extraData: { taskId: task.id, points: task.points }
        }
      });

      if (result.result && result.result.success) {
        // 更新任务状态
        const updatedTasks = this.data.taskList.map(item => {
          if (item.id === taskId) {
            return { ...item, claimed: true };
          }
          return item;
        });

        // 更新积分余额
        const newPoints = this.data.pointsBalance + task.points;

        this.setData({
          taskList: updatedTasks,
          pointsBalance: newPoints
        });

        wx.showToast({ title: `获得 ${task.points} 积分`, icon: 'success' });
        logger.debug('Task reward claimed', { taskId, points: task.points });
      } else {
        wx.showToast({ title: '领取失败', icon: 'error' });
      }
    } catch (error) {
      logger.error('Claim reward failed:', error);
      wx.showToast({ title: '领取失败', icon: 'error' });
    }
  },

  /**
   * 去完成任务
   */
  goToTask(e) {
    const taskId = e.currentTarget.dataset.id;
    const taskUrl = e.currentTarget.dataset.url;
    
    if (taskUrl) {
      logger.debug('Navigating to task', { taskId, url: taskUrl });
      
      // 根据URL决定跳转方式
      if (taskUrl.includes('tab')) {
        wx.switchTab({ url: taskUrl });
      } else {
        wx.navigateTo({ url: taskUrl });
      }
    } else {
      wx.showToast({ title: '任务即将开放', icon: 'none' });
    }
  },

  /**
   * 返回上一页
   */
  goBack() {
    logger.debug('Navigating back');
    wx.navigateBack({
      delta: 1,
      fail: function() {
        wx.switchTab({
          url: '/pages/index/index'
        });
      }
    });
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: '任务中心 - 完成任务赚积分',
      desc: '海量任务等你来挑战',
      path: '/pages/task-center/index'
    };
  }
});