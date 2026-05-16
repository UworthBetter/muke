const logger = require('../../utils/logger').createPageLogger('HomePage');
const navigation = require('../../utils/navigation.js');
const collectionAPI = require('../../src/services/api/collection.js'); // 使用藏品API服务
const cloudResources = require('../../config/cloudResources'); // 引入云端资源配置

Page({
  data: {
    renderer: '',
    sdkVersion: '',
    // 热门模型数据 - 专门显示3D模型
    hotModels: [],
    // 热门藏品数据
    featuredCollections: [],
    // 云端资源URL
    cloudUrls: {
      logo: cloudResources.images.logo,
      category: cloudResources.icons.category,
      blindbox: cloudResources.icons.blindbox,
      synthesis: cloudResources.icons.synthesis,
      invite: cloudResources.icons.invite
    }
  },

  async onLoad() {
    // 获取系统信息
    const systemInfo = wx.getSystemInfoSync();
    this.setData({
      renderer: systemInfo.renderer || 'unknown',
      sdkVersion: systemInfo.SDKVersion || 'unknown'
    });
    
    logger.debug('System Info:', systemInfo);
    logger.debug('WebAssembly support:', typeof WebAssembly !== 'undefined');
    
    // 加载热门藏品数据（显示3D模型）
    await this._loadHotModels();
  },

  onShow() {
    // 页面显示时检查WebAssembly支持
    logger.debug('WebAssembly support on show:', typeof WebAssembly !== 'undefined');
  },
  
  goToNewModelPage() {
    logger.debug('Navigating to new model scene page');
    wx.navigateTo({
      url: '/packages/models/model-new-scene/index',
      success: function(res) {
        logger.debug('Navigation to new model scene page success', res);
        wx.showToast({
          title: '跳转成功',
          icon: 'success'
        });
      },
      fail: function(err) {
        logger.error('Navigation to new model scene page failed:', err);
        wx.showModal({
          title: '跳转失败',
          content: '错误信息: ' + (err.errMsg || JSON.stringify(err)),
          showCancel: false
        });
      }
    });
  },
  
  goToCustomModelPage() {
    logger.debug('Navigating to custom model scene page');
    wx.navigateTo({
      url: '/packages/models/model-custom-example/index',
      success: function(res) {
        logger.debug('Navigation to custom model scene page success', res);
        wx.showToast({
          title: '跳转成功',
          icon: 'success'
        });
      },
      fail: function(err) {
        logger.error('Navigation to custom model scene page failed:', err);
        wx.showModal({
          title: '跳转失败',
          content: '错误信息: ' + (err.errMsg || JSON.stringify(err)),
          showCancel: false
        });
      }
    });
  },
  
  goToGenericModelPage() {
    logger.debug('Navigating to generic model scene page');
    wx.navigateTo({
      url: '/packages/models/model-generic-display/index',
      success: function(res) {
        logger.debug('Navigation to generic model scene page success', res);
        wx.showToast({
          title: '跳转成功',
          icon: 'success'
        });
      },
      fail: function(err) {
        logger.error('Navigation to generic model scene page failed:', err);
        wx.showModal({
          title: '跳转失败',
          content: '错误信息: ' + (err.errMsg || JSON.stringify(err)),
          showCancel: false
        });
      }
    });
  },

  goToCollections() {
    logger.debug('Navigating to collections page');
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

  goToProfile() {
    logger.debug('Navigating to profile page');
    wx.switchTab({
      url: '/pages/profile/index',
      success: function(res) {
        logger.debug('Navigation to profile page success', res);
      },
      fail: function(err) {
        logger.error('Navigation to profile page failed:', err);
        wx.showModal({
          title: '跳转失败',
          content: '错误信息: ' + (err.errMsg || JSON.stringify(err)),
          showCancel: false
        });
      }
    });
  },

  /**
   * 跳转到分类页面
   */
  goToCategory() {
    logger.debug('Navigating to category page');
    wx.switchTab({
      url: '/pages/art-gallery/index',
      fail: function(err) {
        logger.error('Navigation to category page failed:', err);
        wx.showToast({
          title: '暂时无法打开分类',
          icon: 'none'
        });
      }
    });
  },

  /**
   * 跳转到盲盒页面
   */
  goToBlindBox() {
    logger.debug('Navigating to blind box page');
    wx.switchTab({
      url: '/pages/art-gallery/index',
      fail: function(err) {
        logger.error('Navigation to blind box page failed:', err);
        wx.showToast({
          title: '暂时无法打开藏品',
          icon: 'none'
        });
      }
    });
  },

  /**
   * 跳转到合成页面
   */
  goToSynthesis() {
    logger.debug('Navigating to synthesis page');
    this.goToActivityCenter();
  },

  /**
   * 跳转到消息页面
   */
  goToMessages() {
    logger.debug('Navigating to messages page');
    wx.showToast({
      title: '暂无新消息',
      icon: 'none',
      duration: 1500
    });
  },
  

  
  /**
   * 邀请好友功能 - 跳转到详细页面
   */
  inviteFriends() {
    logger.debug('Navigating to invite friends page');
    wx.navigateTo({
      url: '/pages/invite-friends/index',
      success: function(res) {
        logger.debug('Navigation to invite friends page success', res);
      },
      fail: function(err) {
        logger.error('Navigation to invite friends page failed:', err);
        wx.showModal({
          title: '跳转失败',
          content: '无法打开邀请好友页面',
          showCancel: false
        });
      }
    });
  },

  /**
   * 跳转到活动中心页面
   */
  goToActivityCenter() {
    logger.debug('Navigating to activity center page');
    wx.navigateTo({
      url: '/pages/activity-center/index',
      success: function(res) {
        logger.debug('Navigation to activity center page success', res);
      },
      fail: function(err) {
        logger.error('Navigation to activity center page failed:', err);
        wx.showModal({
          title: '跳转失败',
          content: '无法打开活动中心页面',
          showCancel: false
        });
      }
    });
  },

  /**
   * 查看全部藏品 - 跳转到藏品页面
   */
  viewAll() {
    logger.debug('Navigating to collections page from homepage');
    wx.switchTab({
      url: '/pages/art-gallery/index',
      success: function(res) {
        logger.debug('Navigation to collections page success', res);
      },
      fail: function(err) {
        logger.error('Navigation to collections page failed:', err);
        wx.showModal({
          title: '跳转失败',
          content: '无法打开藏品页面',
          showCancel: false
        });
      }
    });
  },

  /**
   * 加载热门模型数据 - 专门显示3D模型，无需跳转
   */
  async _loadHotModels() {
    try {
      logger.debug('开始加载热门3D模型数据');
      
      // 优先使用云端数据获取3D模型类型的藏品
      const result = await collectionAPI.getPaginatedCollections(
        1,
        6,
        { type: '3d' }
      );
      
      if (result && result.list && result.list.length > 0) {
        // 使用云端数据
        const collections = result.list;
        logger.debug('云端3D模型数据加载成功:', collections.length);
        
        // 转换数据格式为前端需要的格式
        const formattedModels = collections.map(item => {
          return {
            id: item._id || item.id,
            type: item.type || '3d',
            title: item.name || item.title,
            creator: item.creator || '云端数据',
            image: this._formatImageUrl(item.previewPath),
            priceLabel: '3D模型',
            priceValue: item.price ? `¥ ${item.price}` : '免费体验',
            modelPath: item.modelPath,
            description: item.description || '精选3D模型',
            author: item.author || '云端数据',
            tags: item.tags || ['3D', '模型'],
            createTime: item.createTime || new Date().toISOString()
          };
        });
        
        this.setData({
          hotModels: formattedModels
        });
        logger.debug('热门3D模型数据设置完成:', formattedModels.length);
      } else {
        // 降级到本地数据
        logger.warn('云端数据为空，使用本地3D模型数据');
        const collectionData = require('../../utils/collectionData');
        const allCollections = collectionData.getAllCollections();
        const modelCollections = allCollections.filter(item => item.type === '3d').slice(0, 6);
        this.setData({
          hotModels: modelCollections
        });
      }
    } catch (error) {
      logger.error('加载热门3D模型数据失败:', error);
      // 降级到本地数据
      const collectionData = require('../../utils/collectionData');
      const allCollections = collectionData.getAllCollections();
      const modelCollections = allCollections.filter(item => item.type === '3d').slice(0, 6);
      this.setData({
        hotModels: modelCollections
      });
    }
  },

  /**
   * 加载首页推荐藏品 - 专门显示3D模型
   */
  async _loadFeaturedCollections() {
    try {
      logger.debug('开始加载首页3D模型藏品');
      
      // 优先使用云端数据获取3D模型类型的藏品
      const result = await collectionAPI.getPaginatedCollections(
        1,
        6,
        { type: '3d' }
      );
      
      if (result && result.list && result.list.length > 0) {
        // 使用云端数据
        const collections = result.list;
        logger.debug('云端3D模型藏品加载成功:', collections.length);
        
        // 转换数据格式为前端需要的格式
        const formattedCollections = collections.map(item => {
          return {
            id: item._id || item.id,
            type: item.type || '3d',
            title: item.name || item.title,
            creator: item.creator || '云端数据',
            image: this._formatImageUrl(item.previewPath),
            priceLabel: '特色藏品',
            priceValue: item.price ? `¥ ${item.price}` : '云端珍藏',
            modelPath: item.modelPath,
            description: item.description || '云端3D模型藏品',
            author: item.author || '云端数据',
            tags: item.tags || ['3D', '云端'],
            createTime: item.createTime || new Date().toISOString()
          };
        });
        
        this.setData({
          featuredCollections: formattedCollections
        });
        logger.debug('首页3D模型藏品设置完成:', formattedCollections.length);
      } else {
        // 降级到本地数据
        logger.warn('云端数据为空，使用本地3D模型数据');
        const collectionData = require('../../utils/collectionData');
        const allCollections = collectionData.getAllCollections();
        const modelCollections = allCollections.filter(item => item.type === '3d').slice(0, 6);
        this.setData({
          featuredCollections: modelCollections
        });
      }
    } catch (error) {
      logger.error('加载首页3D模型藏品失败:', error);
      // 降级到本地数据
      const collectionData = require('../../utils/collectionData');
      const allCollections = collectionData.getAllCollections();
      const modelCollections = allCollections.filter(item => item.type === '3d').slice(0, 6);
      this.setData({
        featuredCollections: modelCollections
      });
    }
  },

  /**
   * 格式化图片URL - 处理云存储路径
   */
  _formatImageUrl(previewPath) {
    if (!previewPath) {
      return cloudResources.images.collections.defaultPreview;
    }

    // 如果是云存储路径，转换为静态托管访问URL
    if (previewPath.startsWith('cloud://')) {
      try {
        // 使用与藏品页面相同的路径转换逻辑
        const staticUrl = this._convertCloudPathToStaticUrl(previewPath);
        if (staticUrl) {
          return staticUrl;
        }
      } catch (error) {
        logger.warn('云存储路径转换失败:', error);
      }
    }

    return previewPath;
  },

  /**
   * 将云存储路径转换为静态托管访问URL
   */
  _convertCloudPathToStaticUrl(cloudPath) {
    try {
      if (!cloudPath || !cloudPath.startsWith('cloud://')) {
        return null;
      }

      // 解析云存储路径格式：cloud://envId.bucket/path/to/file
      const pathRegex = /^cloud:\/\/([^/]+)\/(.+)$/;
      const match = cloudPath.match(pathRegex);

      if (!match) {
        logger.warn('云存储路径格式不正确', { cloudPath });
        return null;
      }

      const [, envIdBucket, filePath] = match;

      // 尝试从云环境信息获取正确的域名
      let staticDomain;
      try {
        // 获取云环境信息
        const systemInfo = wx.getSystemInfoSync();
        const cloudInfo = wx.cloud.getWXContext();

        // 尝试构建静态托管域名
        if (envIdBucket) {
          // 从envId.bucket格式中提取envId
          const envId = envIdBucket.split('.')[0];
          staticDomain = `${envId}-1313349361.tcloudbaseapp.com`;
        } else {
          // 备用域名
          staticDomain = 'cloud1-6g9yfnola1764237-1381446991.tcloudbaseapp.com';
        }
      } catch (envError) {
        // 环境信息获取失败时使用备用域名
        staticDomain = 'cloud1-6g9yfnola1764237-1381446991.tcloudbaseapp.com';
      }

      // 构建静态托管访问URL
      const staticUrl = `https://${staticDomain}/${filePath}`;

      logger.debug('云存储路径转换成功', {
        original: cloudPath,
        staticUrl: staticUrl,
        filePath: filePath,
        envIdBucket: envIdBucket
      });

      return staticUrl;

    } catch (error) {
      logger.error('云存储路径转换失败', { error: error.message, cloudPath });
      return null;
    }
  },

  /**
   * 藏品卡片点击事件
   */
  async onCardTap(e) {
    try {
      const { collectionId, collection } = e.detail;
      logger.debug('Card tapped on homepage', { collectionId, collection });
      
      // 验证藏品ID
      if (!collectionId) {
        logger.error('Invalid collection ID in onCardTap', { collectionId });
        wx.showToast({
          title: '藏品信息无效',
          icon: 'error'
        });
        return;
      }
      
      // 记录用户浏览行为（本地模式）
      await dataManager.recordView(collectionId, 'homepage');
      
      // 使用统一的导航工具跳转到藏品详情页面
      navigation.navigateTo(`/pages/collection-detail/index?id=${collectionId}`, {
        loadingText: '加载藏品详情...',
        showSuccess: true,
        successText: '跳转成功'
      }).then(() => {
        logger.info('Navigated to collection detail from homepage', { collectionId });
      }).catch((error) => {
        logger.error('Failed to navigate to collection detail', { error, collectionId });
      });
    } catch (error) {
      logger.error('Error in onCardTap', error);
      wx.showToast({
        title: '点击事件错误',
        icon: 'error'
      });
    }
  },

  /**
   * 热门藏品点击事件 - 与藏品页面保持一致
   */
  onHotModelTap(e) {
    try {
      const { id } = e.currentTarget.dataset;
      logger.debug('Hot model tapped on homepage', { id });
      
      if (!id) {
        logger.error('Invalid model ID in onHotModelTap', { id });
        wx.showToast({
          title: '模型信息无效',
          icon: 'error'
        });
        return;
      }
      
      // 从热门模型数据中查找对应的藏品信息
      const model = this.data.hotModels.find(item => item.id === id);
      if (!model) {
        logger.error('Model not found in hotModels data', { id });
        wx.showToast({
          title: '藏品信息不存在',
          icon: 'error'
        });
        return;
      }
      
      // 构建模型展示参数，与藏品页面保持一致
      const params = {
        id: model.id,
        title: model.title || '未知藏品',
        type: model.type || 'model',
        description: model.description || '这是一个精美的数字藏品',
        author: model.creator || model.author || '未知艺术家'
      };
      
      // 添加模型路径参数（如果藏品有模型路径）
      if (model.modelPath) {
        params.modelPath = model.modelPath;
      }
      
      // 添加价格相关参数
      if (model.price) {
        params.price = model.price;
      }
      
      if (model.priceLabel) {
        params.priceLabel = model.priceLabel;
      }
      
      // 使用统一的导航工具跳转到模型展示页面，与藏品页面保持一致
      navigation.navigateToModelDisplay(params);
      
      logger.info('成功跳转到模型展示页面', { id });
      
    } catch (error) {
      logger.error('Error in onHotModelTap', error);
      wx.showToast({
        title: '点击事件错误',
        icon: 'error'
      });
    }
  }
})
