const logger = require('../../utils/logger').createPageLogger('ProfilePage');
const loginService = require('../../utils/loginService');
const userDataManager = require('../../utils/userDataManager');

Page({
  data: {
    userInfo: null,
    userId: '',
    userLevel: 'VIP会员',
    collectionCount: 0,
    followCount: 0,
    fansCount: 0,
    isLoggedIn: false
  },

  onLoad(options) {
    logger.debug('Page loaded');
    this.checkLoginStatus();
  },

  onShow() {
    // 页面显示时检查登录状态
    this.checkLoginStatus();
  },

  onShow() {
    // 页面显示时的逻辑
  },

  // 导航方法
  goToHome() {
    wx.switchTab({
      url: '/pages/index/index',
      success: function(res) {
        logger.debug('Navigation to home page success', res);
      },
      fail: function(err) {
        logger.error('Navigation to home page failed:', err);
        wx.showModal({
          title: '跳转失败',
          content: '错误信息: ' + (err.errMsg || JSON.stringify(err)),
          showCancel: false
        });
      }
    });
  },

  goToCollections() {
    wx.switchTab({
      url: '/pages/art-gallery/index',
      success: function(res) {
        logger.debug('Navigation to collections page success', res);
      },
      fail: function(err) {
        logger.error('Navigation to collections page failed:', err);
        wx.showModal({
          title: '跳转失败',
          content: '错误信息: ' + (err.errMsg || JSON.stringify(err)),
          showCancel: false
        });
      }
    });
  },

  // 功能菜单跳转
  goToMyCollections() {
    wx.navigateTo({
      url: '/pages/my-collections/index',
      success: () => {
        logger.info('Navigated to my collections page');
      },
      fail: (error) => {
        logger.error('Failed to navigate to my collections', error);
        wx.showToast({
          title: '页面跳转失败',
          icon: 'error'
        });
      }
    });
  },

  goToMyOrders() {
    wx.navigateTo({
      url: '/pages/my-orders/index',
      success: () => {
        logger.info('Navigated to my orders page');
      },
      fail: (error) => {
        logger.error('Failed to navigate to my orders', error);
        wx.showToast({
          title: '页面跳转失败',
          icon: 'error'
        });
      }
    });
  },

  goToMyNFTs() {
    wx.navigateTo({
      url: '/pages/my-nfts/index',
      success: () => {
        logger.info('Navigated to my NFTs page');
      },
      fail: (error) => {
        logger.error('Failed to navigate to my NFTs', error);
        wx.showToast({
          title: '页面跳转失败',
          icon: 'error'
        });
      }
    });
  },

  goToSettings() {
    wx.navigateTo({
      url: '/pages/settings/index',
      success: () => {
        logger.info('Navigated to settings page');
      },
      fail: (error) => {
        logger.error('Failed to navigate to settings', error);
        wx.showToast({
          title: '页面跳转失败',
          icon: 'error'
        });
      }
    });
  },

  goToHelp() {
    wx.navigateTo({
      url: '/pages/help-center/index',
      success: () => {
        logger.info('Navigated to help center page');
      },
      fail: (error) => {
        logger.error('Failed to navigate to help center', error);
        wx.showToast({
          title: '页面跳转失败',
          icon: 'error'
        });
      }
    });
  },

  goToFeedback() {
    wx.navigateTo({
      url: '/pages/feedback/index',
      success: () => {
        logger.info('Navigated to feedback page');
      },
      fail: (error) => {
        logger.error('Failed to navigate to feedback', error);
        wx.showToast({
          title: '页面跳转失败',
          icon: 'error'
        });
      }
    });
  },

  goToAbout() {
    wx.navigateTo({
      url: '/pages/about/index',
      success: () => {
        logger.info('Navigated to about page');
      },
      fail: (error) => {
        logger.error('Failed to navigate to about', error);
        wx.showToast({
          title: '页面跳转失败',
          icon: 'error'
        });
      }
    });
  },

  onUnload() {
    // 页面卸载时的清理工作
  },

  // 资产触摸交互
  onAssetTouchStart(e) {
    const type = e.currentTarget.dataset.type;
    const query = wx.createSelectorQuery();
    
    query.select(`.asset-item[data-type="${type}"]`).boundingClientRect();
    query.exec((res) => {
      if (res[0]) {
        const rect = res[0];
        const x = e.touches[0].clientX - rect.left;
        const y = e.touches[0].clientY - rect.top;
        
        // 设置鼠标位置变量
        this.setData({
          [`assetMouseX_${type}`]: x,
          [`assetMouseY_${type}`]: y
        });
        
        // 添加触摸反馈类
        this.setData({
          [`assetTouching_${type}`]: true
        });
      }
    });
  },

  onAssetTouchMove(e) {
    const type = e.currentTarget.dataset.type;
    const query = wx.createSelectorQuery();
    
    query.select(`.asset-item[data-type="${type}"]`).boundingClientRect();
    query.exec((res) => {
      if (res[0]) {
        const rect = res[0];
        const x = e.touches[0].clientX - rect.left;
        const y = e.touches[0].clientY - rect.top;
        
        // 更新鼠标位置
        this.setData({
          [`assetMouseX_${type}`]: x,
          [`assetMouseY_${type}`]: y
        });
      }
    });
  },

  onAssetTouchEnd(e) {
    const type = e.currentTarget.dataset.type;
    
    // 移除触摸反馈
    this.setData({
      [`assetTouching_${type}`]: false
    });

    // 添加点击动画效果
    this.animateAssetClick(type);
  },

  // 资产点击动画
  animateAssetClick(type) {
    const query = wx.createSelectorQuery();
    query.select(`.asset-item[data-type="${type}"]`).boundingClientRect();
    query.exec((res) => {
      if (res[0]) {
        // 模拟点击波纹效果
        this.setData({
          [`assetClickAnim_${type}`]: true
        });

        // 300ms后移除动画状态
        setTimeout(() => {
          this.setData({
            [`assetClickAnim_${type}`]: false
          });
        }, 300);
      }
    });
  },

  // 资产数据更新动画
  updateAssetValue(type, newValue) {
    const oldValue = this.data[`assetValue_${type}`];
    if (oldValue !== newValue) {
      // 添加数值变化动画
      this.setData({
        [`assetValueChanging_${type}`]: true,
        [`assetValue_${type}`]: newValue
      });

      setTimeout(() => {
        this.setData({
          [`assetValueChanging_${type}`]: false
        });
      }, 600);
    }
  },

  // 检查登录状态
  async checkLoginStatus() {
    try {
      const isLoggedIn = await loginService.checkLoginStatus();
      if (isLoggedIn) {
        // 登录后从云服务加载完整的用户数据
        await this.loadUserDataFromCloud();
      } else {
        this.setData({
          isLoggedIn: false,
          userInfo: null,
          userId: '',
          userLevel: 'VIP会员',
          collectionCount: 0,
          followCount: 0,
          fansCount: 0,
          balance: 8888.00,
          points: 5280,
          coupons: 3,
          nfts: 28
        });
      }
    } catch (error) {
      console.error('检查登录状态失败:', error);
      this.setData({
        isLoggedIn: false,
        userInfo: null,
        userId: '',
        userLevel: 'VIP会员',
        collectionCount: 0,
        followCount: 0,
        fansCount: 0,
        balance: 8888.00,
        points: 5280,
        coupons: 3,
        nfts: 28
      });
    }
  },

  // 从云服务加载完整的用户数据
  async loadUserDataFromCloud() {
    try {
      // 使用用户数据管理器加载所有数据
      const userData = await userDataManager.loadUserData();
      
      // 获取页面所需的所有数据
      const pageData = userDataManager.getPageData();
      
      this.setData({
        isLoggedIn: true,
        ...pageData
      });
      
    } catch (error) {
      console.error('从云服务加载用户数据失败:', error);
      // 如果云服务失败，使用本地缓存的用户信息
      const userInfo = loginService.getCurrentUser();
      if (userInfo) {
        this.setData({
          isLoggedIn: true,
          userInfo: userInfo,
          userId: this.generateUserId(userInfo),
          userLevel: userInfo.userLevel || 'VIP会员',
          collectionCount: userInfo.collectionCount || 0,
          followCount: userInfo.followCount || 0,
          fansCount: userInfo.fansCount || 0,
          balance: userInfo.balance || 8888.00,
          points: userInfo.points || 5280,
          coupons: userInfo.coupons || 3,
          nfts: userInfo.nfts || 28
        });
      }
    }
  },

  // 生成用户ID（基于openid或昵称）
  generateUserId(userInfo) {
    if (userInfo && userInfo.nickName) {
      // 简单生成一个基于昵称的ID
      let hash = 0;
      for (let i = 0; i < userInfo.nickName.length; i++) {
        hash = ((hash << 5) - hash) + userInfo.nickName.charCodeAt(i);
        hash = hash & hash; // 转换为32位整数
      }
      return Math.abs(hash).toString().substring(0, 8);
    }
    return '88888888';
  },

  // 登录成功回调
  async onLoginSuccess(e) {
    const { userInfo, isNewUser } = e.detail;
    
    try {
      // 登录后从云服务加载完整的用户数据
      await this.loadUserDataFromCloud();

      // 显示欢迎消息
      wx.showToast({
        title: isNewUser ? '欢迎新用户！' : '欢迎回来！',
        icon: 'success',
        duration: 2000
      });
    } catch (error) {
      console.error('登录后加载用户数据失败:', error);
      // 如果云服务失败，使用本地用户信息
      this.setData({
        userInfo: userInfo,
        userId: this.generateUserId(userInfo),
        userLevel: userInfo.userLevel || 'VIP会员',
        collectionCount: userInfo.collectionCount || 0,
        followCount: userInfo.followCount || 0,
        fansCount: userInfo.fansCount || 0,
        balance: userInfo.balance || 8888.00,
        points: userInfo.points || 5280,
        coupons: userInfo.coupons || 3,
        nfts: userInfo.nfts || 28,
        isLoggedIn: true
      });
    }
  },

  // 退出登录回调
  onLogoutSuccess() {
    // 清空用户数据管理器
    userDataManager.clearUserData();
    
    this.setData({
      userInfo: null,
      userId: '',
      userLevel: 'VIP会员',
      isLoggedIn: false,
      collectionCount: 0,
      followCount: 0,
      fansCount: 0,
      balance: 8888.00,
      points: 5280,
      coupons: 3,
      nfts: 28
    });

    wx.showToast({
      title: '已退出登录',
      icon: 'success',
      duration: 1500
    });
  },

  // 处理退出登录
  handleLogout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          // 调用登录服务退出登录
          const loginService = require('../../utils/loginService');
          loginService.logout();
          
          // 更新页面状态
          this.setData({
            userInfo: null,
            userId: '',
            isLoggedIn: false,
            collectionCount: 0,
            followCount: 0,
            fansCount: 0
          });
          
          wx.showToast({
            title: '已退出登录',
            icon: 'success',
            duration: 1500
          });
        }
      }
    });
  }
});