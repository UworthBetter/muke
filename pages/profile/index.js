const logger = require('../../utils/logger').createPageLogger('ProfilePage');
const authService = require('../../services/authService');

Page({
  data: {
    userInfo: null,
    userId: '',
    userLevel: 'VIP会员',
    collectionCount: 0,
    followCount: 0,
    fansCount: 0,
    balance: 0,
    points: 0,
    coupons: 0,
    nfts: 0,
    isLoggedIn: false,
    showAuthDialog: false,
    authAvatarUrl: '',
    authNickName: ''
  },

  onLoad(options) {
    logger.debug('Page loaded');
    this.checkLoginStatus();
  },

  onShow() {
    // 页面显示时检查登录状态
    this.checkLoginStatus();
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
      const isLoggedIn = await authService.isLoggedIn();
      if (isLoggedIn) {
        await this.loadUserDataFromCloud();
      } else {
        this.setData({
          isLoggedIn: false,
          userInfo: null,
          userId: '',
          userLevel: '普通会员',
          collectionCount: 0,
          followCount: 0,
          fansCount: 0,
          balance: 0,
          points: 0,
          coupons: 0,
          nfts: 0
        });
      }
    } catch (error) {
      console.error('检查登录状态失败:', error);
      this.setData({
        isLoggedIn: false,
        userInfo: null,
        userId: '',
        userLevel: '普通会员',
        collectionCount: 0,
        followCount: 0,
        fansCount: 0,
        balance: 0,
        points: 0,
        coupons: 0,
        nfts: 0
      });
    }
  },

  // 从统一认证服务加载完整的用户数据
  async loadUserDataFromCloud() {
    try {
      const user = await authService.getCurrentUser();
      const stats = await authService.getUserStats();

      this.setData({
        isLoggedIn: true,
        userInfo: user,
        userId: user._id,
        userLevel: user.userLevel || '普通会员',
        collectionCount: stats.collectionCount || 0,
        followCount: stats.followCount || 0,
        fansCount: stats.fansCount || 0,
        balance: user.balance || 0,
        points: user.points || 0,
        coupons: user.coupons || 0,
        nfts: user.nfts || 0
      });
    } catch (error) {
      console.error('加载用户数据失败:', error);
      const user = await authService.getCurrentUser();
      if (user && !user.isAnonymous) {
        this.setData({
          isLoggedIn: true,
          userInfo: user,
          userId: user._id,
          userLevel: user.userLevel || '普通会员',
          collectionCount: 0,
          followCount: 0,
          fansCount: 0,
          balance: user.balance || 0,
          points: user.points || 0,
          coupons: user.coupons || 0,
          nfts: user.nfts || 0
        });
      }
    }
  },

  // 登录成功回调
  async onLoginSuccess(e) {
    const { userInfo, isNewUser } = e.detail;

    try {
      await this.loadUserDataFromCloud();

      wx.showToast({
        title: isNewUser ? '欢迎新用户！' : '欢迎回来！',
        icon: 'success',
        duration: 2000
      });
    } catch (error) {
      console.error('登录后加载用户数据失败:', error);
      this.setData({
        userInfo: userInfo,
        userId: userInfo._id || '',
        userLevel: userInfo.userLevel || '普通会员',
        collectionCount: 0,
        followCount: 0,
        fansCount: 0,
        balance: userInfo.balance || 0,
        points: userInfo.points || 0,
        coupons: userInfo.coupons || 0,
        nfts: userInfo.nfts || 0,
        isLoggedIn: true
      });
    }
  },

  // 退出登录回调
  onLogoutSuccess() {
    this.setData({
      userInfo: null,
      userId: '',
      userLevel: '普通会员',
      isLoggedIn: false,
      collectionCount: 0,
      followCount: 0,
      fansCount: 0,
      balance: 0,
      points: 0,
      coupons: 0,
      nfts: 0
    });

    wx.showToast({
      title: '已退出登录',
      icon: 'success',
      duration: 1500
    });
  },

  // 授权弹窗相关方法
  onAuthStart() {
    this.setData({
      showAuthDialog: true,
      authAvatarUrl: '/assets/temp/avatar1.png',
      authNickName: ''
    });
  },

  onChooseAvatar(e) {
    const avatarUrl = e.detail.avatarUrl;
    if (avatarUrl) {
      this.setData({ authAvatarUrl: avatarUrl });
    }
  },

  onNicknameInput(e) {
    this.setData({ authNickName: e.detail.value });
  },

  onAuthCancel() {
    this.setData({
      showAuthDialog: false,
      authAvatarUrl: '',
      authNickName: ''
    });
  },

  async onAuthConfirm() {
    const { authAvatarUrl, authNickName } = this.data;

    if (!authNickName || !authNickName.trim()) {
      wx.showToast({ title: '请输入昵称', icon: 'none' });
      return;
    }

    try {
      wx.showLoading({ title: '登录中...', mask: true });

      const loginBtn = this.selectComponent('#loginBtn');
      const userInfo = {
        nickName: authNickName.trim(),
        avatarUrl: authAvatarUrl || '/assets/temp/avatar1.png'
      };

      const result = await loginBtn.confirmLogin(userInfo);

      this.setData({
        showAuthDialog: false,
        authAvatarUrl: '',
        authNickName: ''
      });

      wx.hideLoading();

      // 刷新页面用户数据
      await this.loadUserDataFromCloud();

      wx.showToast({
        title: result.isNewUser ? '欢迎新用户！' : '登录成功',
        icon: 'success',
        duration: 2000
      });
    } catch (error) {
      wx.hideLoading();
      console.error('登录失败:', error);
      wx.showToast({
        title: error.message || '登录失败，请重试',
        icon: 'error',
        duration: 2000
      });
    }
  },

  // 处理退出登录
  handleLogout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: async (res) => {
        if (res.confirm) {
          await authService.logout();

          this.setData({
            userInfo: null,
            userId: '',
            isLoggedIn: false,
            userLevel: '普通会员',
            collectionCount: 0,
            followCount: 0,
            fansCount: 0,
            balance: 0,
            points: 0,
            coupons: 0,
            nfts: 0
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
