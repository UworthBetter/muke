const logger = require('../../utils/logger').createPageLogger('PointsMallPage');
const userAuth = require('../../utils/userAuth');

Page({
  data: {
    pointsBalance: 0,
    currentCategory: 'all',
    goodsList: []
  },

  onLoad(options) {
    logger.debug('Points mall page loaded');
    this._loadGoodsData();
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
   * 加载商品数据
   */
  async _loadGoodsData() {
    try {
      // 模拟商品数据 - 实际应从云函数获取
      const mockGoods = [
        {
          id: 1,
          name: '限量版数字藏品',
          description: '艺术家亲笔签名数字作品',
          points: 5000,
          image: '/assets/temp/avatar1.png',
          category: 'virtual'
        },
        {
          id: 2,
          name: 'VIP会员月卡',
          description: '享受30天VIP特权',
          points: 1000,
          image: '/assets/temp/avatar2.png',
          category: 'virtual'
        },
        {
          id: 3,
          name: '艺术周边礼盒',
          description: '精美艺术主题礼品套装',
          points: 3000,
          image: '/assets/temp/avatar3.png',
          category: 'physical'
        },
        {
          id: 4,
          name: '全场8折优惠券',
          description: '无门槛使用',
          points: 200,
          image: '/assets/temp/avatar4.png',
          category: 'coupon'
        }
      ];

      this.setData({
        goodsList: mockGoods
      });
      logger.debug('Goods data loaded', { count: mockGoods.length });
    } catch (error) {
      logger.error('Failed to load goods data:', error);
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
   * 兑换商品
   */
  async exchangeGoods(e) {
    const goodsId = e.currentTarget.dataset.id;
    const goods = this.data.goodsList.find(item => item.id === goodsId);
    
    if (!goods) {
      wx.showToast({ title: '商品不存在', icon: 'error' });
      return;
    }

    if (goods.points > this.data.pointsBalance) {
      wx.showToast({ title: '积分不足', icon: 'error' });
      return;
    }

    try {
      // 确认兑换
      const res = await new Promise((resolve, reject) => {
        wx.showModal({
          title: '确认兑换',
          content: `确定要用 ${goods.points} 积分兑换 ${goods.name} 吗？`,
          success: resolve,
          fail: reject
        });
      });

      if (res.confirm) {
        // 调用云函数进行兑换
        const result = await wx.cloud.callFunction({
          name: 'user-auth',
          data: {
            action: 'recordAction',
            actionType: 'points_exchange',
            extraData: { goodsId: goods.id, points: goods.points }
          }
        });

        if (result.result && result.result.success) {
          // 更新积分余额
          const newPoints = this.data.pointsBalance - goods.points;
          this.setData({
            pointsBalance: newPoints
          });

          wx.showToast({ title: '兑换成功', icon: 'success' });
          logger.debug('Goods exchanged successfully', { goodsId, points: goods.points });
        } else {
          wx.showToast({ title: '兑换失败', icon: 'error' });
        }
      }
    } catch (error) {
      logger.error('Exchange goods failed:', error);
      wx.showToast({ title: '兑换失败', icon: 'error' });
    }
  },

  /**
   * 跳转到商品详情
   */
  goToGoodsDetail(e) {
    const goodsId = e.currentTarget.dataset.id;
    logger.debug('Navigating to goods detail', { goodsId });
    // 实际应跳转到商品详情页面
    wx.showToast({ title: '商品详情即将开放', icon: 'none' });
  },

  /**
   * 跳转到充值页面
   */
  goToRecharge() {
    logger.debug('Navigating to recharge page');
    wx.showToast({ title: '充值功能即将开放', icon: 'none' });
  },

  /**
   * 跳转到积分明细
   */
  goToPointsHistory() {
    logger.debug('Navigating to points history');
    wx.showToast({ title: '积分明细即将开放', icon: 'none' });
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
      title: '积分商城 - 用积分兑换精美礼品',
      desc: '海量商品等你来兑换',
      path: '/pages/points-mall/index'
    };
  }
});