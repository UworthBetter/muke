var sceneReadyBehavior = require('./scene-ready');
const cloudService = require('../../../utils/services/cloudService');
const cloudDataManager = require('../../../utils/cloudDataManager');
const cloudModelConfig = require('../../../config/cloudModelConfig');
const authService = require('../../../services/authService');
const logger = require('../../../utils/logger').createPageLogger('GenericModelDisplayPage');
const modelCache = require('../../../utils/modelCache');
const config = require('../../../config/index.js');

Page({
  behaviors: [sceneReadyBehavior],
  
  data: {
    scene: null,
    progress: 0,
    loaded: false,
    error: false,
    errorMsg: '',
    assetLoadState: '未开始',
    assetCount: 0,
    
    // 云端模型加载状态
    cloudModelLoading: false,
    cloudModelStatus: '未开始',
    cloudModelProgress: 0,
    cloudModelError: false,
    cloudModelErrorMsg: '',
    
    // 云端连接配置
    cloudConfig: cloudModelConfig.getConfig(),
    
    // 渲染尺寸
    renderWidth: 375,
    renderHeight: 300,
    width: 375,
    height: 300,
    top: 0,
    left: 0,
    
    // 页面标题
    pageTitle: '星空幻想',

    // 现代国潮动画状态
    cardAnimations: [],
    scrollAnimations: null,
    
    // 模型配置（使用默认值）
    modelConfig: {
      modelPath: '',
      envPath: config.models.envPath,
      position: '0 0 0',
      scale: '2.7 2.7 2.7',
      rotation: '0 0 0',
      cameraPosition: '0 0 3',
      cameraClearColor: '0.925 0.925 0.925 1',
      cameraNear: 0.1,
      cameraFar: 2000,
      cameraFov: 60,
      ambientLightColor: '1 1 1',
      ambientLightIntensity: 1.2,
      mainLightRotation: '40 180 0',
      mainLightColor: '1 1 1',
      mainLightIntensity: 3,
      fillLightRotation: '40 0 0',
      fillLightColor: '0.8 0.8 0.8',
      fillLightIntensity: 1.5,
      backLightRotation: '0 90 0',
      backLightColor: '0.6 0.6 0.6',
      backLightIntensity: 1,
      renderScale: 1.0,
      antialias: true,
      preserveDrawingBuffer: true,
      fps: 60,
      dpiScale: 1.0
    },
    
    // 模型信息
    modelInfo: null,

    // 数字藏品信息（与数据库字段匹配）
    collectionInfo: {
      creator: '传统工艺大师',
      creatorAvatar: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/avatars/default-avatar.jpg',
      creatorBio: '专业数字艺术创作者',
      issueDate: '2024-01-01',
      edition: '限量版',
      totalEdition: '100',
      currentPrice: '299',
      highestPrice: '399',
      description: '传统年画门神3D模型基于中国传统年画艺术创作，门神形象威武庄严，色彩鲜艳，细节精致。模型采用高精度建模技术，适合用于文化展示、教育应用和数字艺术创作。',
      detailedDescription: '传统年画门神3D模型基于中国传统年画艺术创作，门神形象威武庄严，色彩鲜艳，细节精致。模型采用高精度建模技术，适合用于文化展示、教育应用和数字艺术创作。',
      dimensions: '30cm × 20cm × 5cm',
      material: '数字模型',
      year: 2024,
      contractAddress: '',
      tokenId: '',
      blockchain: '',
      likes: '89',
      shares: '0',
      comments: '0',
      inventory: '50',
      stock: 50,
      views: 156,
      timeLeft: '长期有效',
      isCertified: true,
      tags: [],
      creationTime: '',
      fileSize: '',
      rarity: '',
      rarityColor: '',
      category: '',
      story: '',
      craftsmanship: '',
      culturalBackground: '',
      certificateId: '',
      priceValue: '',
      priceLabel: '',
      image: ''
    },
    
    // 收藏状态
    isLiked: false,
    isFavorite: false,
    collectionId: '',

    // 推荐藏品
    recommendedCollections: [],
    
    // 用户信息
    userInfo: {
      avatar: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/avatars/default-avatar.jpg',
      nickname: '访客用户'
    },
    
    // 讨论区相关数据
    comments: [],
    totalComments: 0,
    commentContent: '',
    currentSort: 'latest', // 'latest' | 'hot'
    loading: false,
    hasMoreComments: true,
    commentsPerPage: 10,
    currentPage: 1,
    
    // 用户相关
    currentUserId: '',
  },

  onLoad: function(options) {
    logger.debug('Page loaded with options:', options);

    var modelPath = 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/model.glb';
    if (options.modelPath) {
      modelPath = decodeURIComponent(options.modelPath);
    } else if (options.id === 'model2') {
      modelPath = 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/model2.glb';
    }

    var deviceInfo = wx.getDeviceInfo();
    var isHighPerf = deviceInfo.platform === 'devtools' || deviceInfo.benchmarkLevel >= 0;

    // 设置collectionId
    if (options.id) {
      this.setData({ collectionId: options.id });
    }

    var updateData = {
      'modelConfig.renderScale': isHighPerf ? 1.0 : 0.8,
      'modelConfig.antialias': isHighPerf,
      'modelConfig.fps': isHighPerf ? 60 : 30,
      'modelConfig.dpiScale': isHighPerf ? 1.0 : 0.8,
      'modelConfig.ambientLightIntensity': isHighPerf ? 1.2 : 1.0,
      'modelConfig.mainLightIntensity': isHighPerf ? 3 : 2,
      'modelConfig.fillLightIntensity': isHighPerf ? 1.5 : 1.2,
      'modelConfig.backLightIntensity': isHighPerf ? 1 : 0.8,
      loaded: false,
      error: false
    };

    if (options.title) updateData.pageTitle = decodeURIComponent(options.title);
    if (options.description) updateData['collectionInfo.description'] = decodeURIComponent(options.description);
    if (options.author) updateData['collectionInfo.creator'] = decodeURIComponent(options.author);
    if (options.price) updateData['collectionInfo.currentPrice'] = decodeURIComponent(options.price);
    if (options.priceLabel) updateData['collectionInfo.edition'] = decodeURIComponent(options.priceLabel);

    this.setData(updateData);

    this._setupCollectionInfo(options.id, options);

    var self = this;
    wx.showLoading({ title: '加载中...', mask: true });

    // 先缓存模型到本地，再设置路径触发渲染
    this._resolveAndSetModelPath(modelPath);

    Promise.all([
      this._loadCollectionFromCloud(options.id),
      this._recordPageView(options.id),
      this._loadRecommendedCollections(),
      this._initDiscussionSection(options.id),
      this._loadFavoriteStatus(options.id)
    ]).catch(function(error) {
      logger.error('Failed to load page data:', error);
    }).finally(function() {
      wx.hideLoading();
      self._initModernAnimations();
    });
  },

  // 解析并设置模型路径（使用静态托管URL）
  async _resolveAndSetModelPath(modelPath) {
    // 本地路径直接使用
    if (!modelPath || modelPath.startsWith('/')) {
      this.setData({ 'modelConfig.modelPath': modelPath || 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/model.glb' });
      return;
    }

    // cloud:// 路径：转换为静态托管URL
    if (modelPath.startsWith('cloud://')) {
      const httpsUrl = config.resolveCloudModelUrl(modelPath);
      if (httpsUrl) {
        // 先检查缓存，命中则直接用本地文件
        const cached = modelCache.getCachedLocalModelPath(httpsUrl);
        if (cached) {
          logger.debug('模型缓存命中，直接使用本地文件');
          this.setData({ 'modelConfig.modelPath': cached });
          return;
        }
        // 未命中：立即用HTTPS URL渲染（不阻塞），后台下载缓存
        this.setData({ 'modelConfig.modelPath': httpsUrl });
        modelCache.getLocalModelPath(httpsUrl).catch(e => {
          logger.warn('后台缓存模型失败:', e);
        });
        return;
      }
    }

    // HTTPS路径：同样先检查缓存
    if (/^https?:\/\//i.test(modelPath)) {
      const cached = modelCache.getCachedLocalModelPath(modelPath);
      if (cached) {
        logger.debug('模型缓存命中，直接使用本地文件');
        this.setData({ 'modelConfig.modelPath': cached });
        return;
      }
      // 未命中：立即渲染，后台缓存
      this.setData({ 'modelConfig.modelPath': modelPath });
      modelCache.getLocalModelPath(modelPath).catch(e => {
        logger.warn('后台缓存模型失败:', e);
      });
      return;
    }

    // 兜底：直接使用原始路径
    this.setData({ 'modelConfig.modelPath': modelPath });
  },
  
  // 根据藏品ID设置个性化信息（与数据库藏品信息匹配）
  _setupCollectionInfo(collectionId, options) {
    // 根据不同的藏品ID设置不同的信息，与数据库中的藏品信息对应
    const collectionInfo = {
      'model-1': {
        creator: '传统工艺大师',
        creatorBio: '专业数字艺术创作者',
        currentPrice: '299',
        highestPrice: '399',
        description: options.description || '传统年画门神3D模型基于中国传统年画艺术创作，门神形象威武庄严，色彩鲜艳，细节精致。模型采用高精度建模技术，适合用于文化展示、教育应用和数字艺术创作。',
        detailedDescription: '传统年画门神3D模型基于中国传统年画艺术创作，门神形象威武庄严，色彩鲜艳，细节精致。模型采用高精度建模技术，适合用于文化展示、教育应用和数字艺术创作。',
        dimensions: '30cm × 20cm × 5cm',
        material: '数字模型',
        year: 2024,
        edition: '限量版',
        totalEdition: '100',
        stock: 50,
        views: 156,
        likes: 89
      },
      'model2': {
        creator: '民间艺术家',
        creatorBio: '专业数字艺术创作者',
        currentPrice: '199',
        highestPrice: '299',
        description: options.description || '可爱的年画娃娃3D模型，融合了传统年画元素与现代审美。娃娃形象活泼可爱，色彩明快，适合儿童教育、节日装饰和文化创意产品开发。',
        detailedDescription: '可爱的年画娃娃3D模型，融合了传统年画元素与现代审美。娃娃形象活泼可爱，色彩明快，适合儿童教育、节日装饰和文化创意产品开发。',
        dimensions: '25cm × 20cm × 5cm',
        material: '数字模型',
        year: 2024,
        edition: '普通版',
        totalEdition: '100',
        stock: 100,
        views: 234,
        likes: 156
      },
      '2': {
        creator: '历史文化研究所',
        creatorBio: '专业数字艺术创作者',
        currentPrice: '399',
        highestPrice: '499',
        description: options.description || '宋代文学家苏轼3D模型，基于历史文献和画像精心还原。模型展现了苏轼的文人气质和风采，适合用于历史教育、文化展览和学术研究。',
        detailedDescription: '宋代文学家苏轼3D模型，基于历史文献和画像精心还原。模型展现了苏轼的文人气质和风采，适合用于历史教育、文化展览和学术研究。',
        dimensions: '35cm × 25cm × 8cm',
        material: '数字模型',
        year: 2024,
        edition: '珍藏版',
        totalEdition: '100',
        stock: 30,
        views: 189,
        likes: 112
      },
      '3': {
        creator: '古典文学工作室',
        creatorBio: '专业数字艺术创作者',
        currentPrice: '349',
        highestPrice: '449',
        description: options.description || '水浒传英雄武松3D模型，根据古典文学名著《水浒传》中的武松形象创作。模型展现了武松的英勇形象和豪迈气概，适合文学教育、游戏开发和影视制作。',
        detailedDescription: '水浒传英雄武松3D模型，根据古典文学名著《水浒传》中的武松形象创作。模型展现了武松的英勇形象和豪迈气概，适合文学教育、游戏开发和影视制作。',
        dimensions: '32cm × 22cm × 7cm',
        material: '数字模型',
        year: 2024,
        edition: '特别版',
        totalEdition: '100',
        stock: 45,
        views: 267,
        likes: 178
      },
      '4': {
        creator: '历史文物数字化中心',
        creatorBio: '专业数字艺术创作者',
        currentPrice: '279',
        highestPrice: '379',
        description: options.description || '古代科举状元3D模型，展现了古代科举制度中状元的荣耀形象。模型细节丰富，服饰考究，适合用于历史教育、文化展示和影视制作。',
        detailedDescription: '古代科举状元3D模型，展现了古代科举制度中状元的荣耀形象。模型细节丰富，服饰考究，适合用于历史教育、文化展示和影视制作。',
        dimensions: '28cm × 20cm × 6cm',
        material: '数字模型',
        year: 2024,
        edition: '标准版',
        totalEdition: '100',
        stock: 75,
        views: 198,
        likes: 134
      }
    };
    
    const info = collectionInfo[collectionId] || collectionInfo['model-1'];
    
    this.setData({
      'collectionInfo.creator': info.creator,
      'collectionInfo.creatorBio': info.creatorBio,
      'collectionInfo.currentPrice': info.currentPrice,
      'collectionInfo.highestPrice': info.highestPrice,
      'collectionInfo.description': info.description,
      'collectionInfo.edition': info.edition,
      'collectionInfo.totalEdition': info.totalEdition,
      modelInfo: {
        id: collectionId,
        name: this.data.pageTitle || '默认模型',
        path: this.data.modelConfig.modelPath
      }
    });
  },
  
  // 从云端加载藏品详情
  async _loadCollectionFromCloud(collectionId) {
    if (!collectionId || collectionId === 'model-1' || collectionId === 'model2') {
      logger.debug('使用本地数据，跳过云端加载');
      return;
    }
    
    try {
      const result = await cloudService.getCollectionById(collectionId);
      
      if (result.success && result.data) {
        const collection = result.data;
        
        // 记录用户浏览行为（异步执行，不阻塞页面加载）
        this._recordUserView(collectionId);
        
        // 更新藏品信息（与数据库字段匹配）
        this.setData({
          pageTitle: collection.name || collection.title || this.data.pageTitle,
          'collectionInfo.creator': collection.creator || this.data.collectionInfo.creator,
          'collectionInfo.creatorBio': collection.creatorBio || this.data.collectionInfo.creatorBio,
          'collectionInfo.currentPrice': collection.price ? collection.price.toString() : this.data.collectionInfo.currentPrice,
          'collectionInfo.description': collection.description || this.data.collectionInfo.description,
          'collectionInfo.detailedDescription': collection.detailedDescription || collection.description || this.data.collectionInfo.detailedDescription,
          'collectionInfo.dimensions': collection.dimensions || this.data.collectionInfo.dimensions,
          'collectionInfo.material': collection.material || this.data.collectionInfo.material,
          'collectionInfo.year': collection.year || this.data.collectionInfo.year,
          'collectionInfo.edition': collection.edition || this.data.collectionInfo.edition,
          'collectionInfo.stock': collection.stock || this.data.collectionInfo.stock,
          'collectionInfo.views': collection.views || this.data.collectionInfo.views,
          'collectionInfo.likes': collection.likes ? collection.likes.toString() : this.data.collectionInfo.likes,
          'collectionInfo.tags': collection.tags || this.data.collectionInfo.tags,
          'collectionInfo.creationTime': collection.creationTime || collection.createTime || this.data.collectionInfo.creationTime,
          'collectionInfo.fileSize': collection.fileSize || this.data.collectionInfo.fileSize,
          'collectionInfo.rarity': collection.rarity || this.data.collectionInfo.rarity,
          'collectionInfo.rarityColor': collection.rarityColor || this.data.collectionInfo.rarityColor,
          'collectionInfo.category': collection.category || this.data.collectionInfo.category,
          'collectionInfo.story': collection.story || this.data.collectionInfo.story,
          'collectionInfo.craftsmanship': collection.craftsmanship || this.data.collectionInfo.craftsmanship,
          'collectionInfo.culturalBackground': collection.culturalBackground || this.data.collectionInfo.culturalBackground,
          'collectionInfo.certificateId': collection.certificateId || this.data.collectionInfo.certificateId,
          'collectionInfo.priceValue': collection.priceValue || this.data.collectionInfo.priceValue,
          'collectionInfo.priceLabel': collection.priceLabel || this.data.collectionInfo.priceLabel,
          'collectionInfo.image': collection.image || this.data.collectionInfo.image
        });
        
        logger.debug('藏品数据从云端加载成功', collection);
      }
    } catch (error) {
      logger.warn('从云端加载藏品数据失败，使用本地数据:', error);
    }
  },
  
  // 记录页面访问
  async _recordPageView(collectionId) {
    try {
      await cloudDataManager.recordView(collectionId, 'model-display');
    } catch (error) {
      logger.warn('记录页面访问失败:', error);
    }
  },
  
  // 从云存储获取模型URL
  async _getCloudModelUrl(cloudPath) {
    try {
      logger.debug('开始处理云存储路径:', cloudPath);
      
      // 使用增强版cloudDataManager获取云存储URL
      const modelName = this._extractModelNameFromCloudPath(cloudPath);
      if (modelName) {
        logger.debug('提取到模型名称:', modelName);
        const modelUrl = await cloudDataManager.getModelUrl(modelName);
        logger.debug('通过cloudDataManager获取到模型URL:', modelUrl);
        return modelUrl;
      }
      
      logger.debug('无法提取模型名称，直接处理云存储路径');
      
      // 直接处理云存储路径
      const result = await wx.cloud.getTempFileURL({
        fileList: [cloudPath]
      });
      
      if (result.fileList && result.fileList.length > 0) {
        const tempUrl = result.fileList[0].tempFileURL;
        logger.debug('获取到临时URL:', tempUrl);
        return tempUrl;
      }
      
      throw new Error('获取云存储链接失败');
    } catch (error) {
      logger.error('获取云存储模型URL失败:', error);
      throw error;
    }
  },
  
  // 从云存储路径提取模型名称
  _extractModelNameFromCloudPath(cloudPath) {
    if (!cloudPath) return null;
    
    logger.debug('尝试提取模型名称，云存储路径:', cloudPath);
    
    // 匹配实际的云存储路径格式：
    // cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/models/model.glb
    const pattern = /cloud:\/\/[^\/]+\/assets\/models\/(.+)\.glb$/;
    const match = cloudPath.match(pattern);
    
    if (match && match[1]) {
      const modelName = match[1];
      logger.debug('成功提取模型名称:', modelName);
      return modelName;
    }
    
    logger.debug('无法匹配云存储路径格式');
    return null;
  },

  // 显示云端模型加载状态
  _showCloudModelLoading(message = '正在加载云端模型...') {
    this.setData({
      cloudModelLoading: true,
      cloudModelStatus: message,
      cloudModelProgress: 0,
      cloudModelError: false,
      cloudModelErrorMsg: ''
    });
    
    logger.debug('云端模型加载状态:', message);
  },

  // 更新云端模型加载进度
  _updateCloudModelProgress(progress, message = '') {
    this.setData({
      cloudModelProgress: progress,
      cloudModelStatus: message || `加载中... ${progress}%`
    });
  },

  // 显示云端模型加载成功
  _showCloudModelSuccess(message = '云端模型加载成功') {
    this.setData({
      cloudModelLoading: false,
      cloudModelStatus: message,
      cloudModelProgress: 100,
      cloudModelError: false,
      cloudModelErrorMsg: ''
    });
    
    // 3秒后清除成功状态
    setTimeout(() => {
      this.setData({
        cloudModelStatus: '云端模型已就绪'
      });
    }, 3000);
    
    logger.debug('云端模型加载成功:', message);
  },

  // 显示云端模型加载错误
  _showCloudModelError(errorMessage = '云端模型加载失败') {
    this.setData({
      cloudModelLoading: false,
      cloudModelStatus: '加载失败',
      cloudModelProgress: 0,
      cloudModelError: true,
      cloudModelErrorMsg: errorMessage
    });
    
    logger.error('云端模型加载失败:', errorMessage);
  },

  // 显示云端模型状态
  _showCloudModelStatus(message) {
    this.setData({
      cloudModelStatus: message,
      cloudModelLoading: false
    });
  },
  
  // 加载推荐藏品
  async _loadRecommendedCollections() {
    try {
      logger.debug('开始加载推荐藏品...');
      
      // 尝试获取个性化推荐
      let result = await this._getPersonalizedRecommendations('current-user', 4);
      
      // 如果个性化推荐失败，使用热门推荐
      if (!result.success || !result.data || result.data.length === 0) {
        logger.debug('个性化推荐失败，使用热门推荐');
        result = await cloudService.getHotCollections(4);
      }
      
      logger.debug('推荐藏品API返回结果:', result);
      
      if (result.success && result.data && result.data.length > 0) {
        const recommended = await Promise.all(result.data.map(async (item, index) => {
          // 处理云存储路径，转换为可用的图片URL
          let imageUrl = 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/default.jpg';
          if (item.previewPath && item.previewPath.startsWith('cloud://')) {
            // 如果是云存储路径，尝试获取临时链接
            try {
              const tempUrl = await cloudService.getTempFileURL(item.previewPath);
              imageUrl = tempUrl;
            } catch (error) {
              console.warn('获取云存储图片临时链接失败:', error);
              // 使用默认图片作为降级方案
              imageUrl = 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/default.jpg';
            }
          } else if (item.previewPath) {
            imageUrl = item.previewPath;
          }
          
          // 计算热度分数
          const hotScore = this._calculateHotScore(item.views, item.createTime);
          
          return {
            id: item._id || item.id || `recommend-${index}`,
            image: imageUrl,
            title: item.name || item.title || '未知藏品',
            price: item.price ? item.price.toString() : '0',
            views: item.views || 0,
            hotScore: hotScore
          };
        }));
        
        // 按热度分数排序
        recommended.sort((a, b) => b.hotScore - a.hotScore);
        
        this.setData({
          recommendedCollections: recommended
        });
        
        logger.debug('推荐藏品加载成功', recommended);
      } else {
        logger.debug('云端无数据或数据为空，使用降级数据');
        // 如果云端没有数据，使用数据库中的真实藏品数据
        this._loadFallbackRecommendedCollections();
      }
    } catch (error) {
      logger.warn('加载推荐藏品失败:', error);
      // 使用降级推荐数据
      this._loadFallbackRecommendedCollections();
    }
  },
  
  // 降级推荐藏品数据（使用本地图片，避免云存储路径问题）
  _loadFallbackRecommendedCollections() {
    const fallbackCollections = [
      {
        id: '4ea4942768f39662034dd5233763082d',
        image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/temp/collection1.jpg',
        title: '年画门神',
        price: '299'
      },
      {
        id: 'a8b8467568f3966a0357efac4c690d6a',
        image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/temp/collection2.jpg',
        title: '年画娃娃',
        price: '199'
      },
      {
        id: '4ea4942768f39671034dd5fc49fa645d',
        image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/temp/collection3.jpg',
        title: '苏轼',
        price: '399'
      },
      {
        id: '5c64f3fb68f396780354d9ce39ffb4e9',
        image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/default-preview.jpg',
        title: '武松',
        price: '349'
      }
    ];

    this.setData({
      recommendedCollections: fallbackCollections
    });

    logger.debug('使用降级推荐藏品数据', fallbackCollections);
  },
  
  // 记录用户浏览行为
  async _recordUserView(collectionId) {
    if (!collectionId) return;
    
    try {
      // 记录用户浏览行为到用户行为表
      await cloudService.recordUserAction({
        actionType: 'view',
        collectionId: collectionId,
        timestamp: Date.now()
      });
      
      logger.debug('用户浏览行为记录成功:', collectionId);
    } catch (error) {
      logger.warn('记录用户浏览行为失败:', error);
      // 静默失败，不影响主要功能
    }
  },
  
  // 计算热门藏品（基于浏览量和时间权重）
  _calculateHotScore(views, createTime, weight = 0.7) {
    // 基础热度 = 浏览量
    const baseScore = views || 0;
    
    // 时间衰减因子（越新的藏品权重越高）
    const now = Date.now();
    const timeDiff = now - (createTime || now);
    const timeFactor = Math.max(0, 1 - (timeDiff / (30 * 24 * 60 * 60 * 1000))); // 30天衰减
    
    // 综合热度 = 基础热度 * 时间因子
    const hotScore = baseScore * (weight + (1 - weight) * timeFactor);
    
    return Math.round(hotScore);
  },
  
  // 获取用户浏览历史
  async _getUserViewHistory(limit = 10) {
    try {
      const result = await cloudService.getUserActions({
        actionType: 'view',
        limit: limit
      });
      
      if (result.success && result.data) {
        return result.data;
      }
    } catch (error) {
      logger.warn('获取用户浏览历史失败:', error);
    }
    
    return [];
  },
  
  // 基于用户行为推荐藏品
  async _getPersonalizedRecommendations(_userId, limit = 4) {
    try {
      // 获取用户浏览历史
      const viewHistory = await this._getUserViewHistory(20);
      
      if (viewHistory.length === 0) {
        // 如果没有浏览历史，返回热门推荐
        return await cloudService.getHotCollections(limit);
      }
      
      // 分析用户偏好（基于浏览的藏品类型）
      const preferredTypes = this._analyzeUserPreferences(viewHistory);
      
      // 基于偏好获取推荐
      const result = await cloudService.getCollectionsByType({
        types: preferredTypes,
        limit: limit
      });
      
      return result;
    } catch (error) {
      logger.warn('个性化推荐失败:', error);
      // 降级到热门推荐
      return await cloudService.getHotCollections(limit);
    }
  },
  
  // 分析用户偏好
  _analyzeUserPreferences(viewHistory) {
    const typeCounts = {};
    
    viewHistory.forEach(record => {
      if (record.collectionType) {
        typeCounts[record.collectionType] = (typeCounts[record.collectionType] || 0) + 1;
      }
    });
    
    // 返回最常浏览的类型（最多3个）
    return Object.keys(typeCounts)
      .sort((a, b) => typeCounts[b] - typeCounts[a])
      .slice(0, 3);
  },
  


  handleReady({detail}) {
    logger.debug('XR scene is ready', detail);
    // 直接赋值给this.scene供share-behavior使用
    this.scene = detail.value;
    
    // 隐藏导航栏
    wx.hideHomeButton();
    
    // 计算并设置模型框架位置
    this._calculateModelFrame();
  },

  handleAssetsProgress({detail}) {
    logger.debug('Assets progress', detail.value);
    const progress = Math.round(detail.value.progress * 100);
    this.setData({
      progress: progress,
      assetLoadState: '资源加载中',
      assetCount: detail.value.total || 0
    });
  },

  handleAssetsLoaded({detail}) {
    logger.debug('Assets loaded', detail.value);
    this.setData({
      loaded: true,
      error: false,
      assetLoadState: '资源加载完成'
    });
  },

  handleAssetsError({detail}) {
    logger.error('Assets error', detail);
    this.setData({
      error: true,
      errorMsg: detail.error || '模型加载失败',
      assetLoadState: '资源加载失败'
    });
  },

  handleSceneError({detail}) {
    logger.error('Scene error', detail);
    this.setData({
      error: true,
      errorMsg: detail.error || '场景加载失败',
      assetLoadState: '场景加载失败'
    });
  },

  handleRaf: function() {
    // 空实现，移除调试日志
  },

  // 返回上一页
  goBack() {
    wx.navigateBack({
      delta: 1,
      fail: () => {
        // 如果无法返回，跳转到首页
        wx.switchTab({
          url: '/pages/index/index'
        });
      }
    });
  },

  // 切换收藏状态
  async toggleFavorite() {
    const { collectionId } = this.data;
    if (!collectionId) return;

    try {
      const result = await cloudDataManager.toggleFavorite(collectionId);
      if (!result || !result.success) {
        throw new Error(result?.message || '操作失败');
      }

      const newIsFavorite = result.data.isFavorite;
      this.setData({ isFavorite: newIsFavorite });

      wx.showToast({
        title: newIsFavorite ? '已收藏' : '已取消收藏',
        icon: 'success',
        duration: 1000
      });
    } catch (error) {
      logger.error('收藏操作失败:', error);
      wx.showToast({
        title: error.message || '操作失败',
        icon: 'error'
      });
    }
  },

  // 分享藏品
  shareCollection() {
    wx.showToast({ title: '分享功能已触发', icon: 'success' });
  },

  // 页面分享配置
  onShareAppMessage() {
    const { pageTitle, collectionInfo, collectionId } = this.data;
    return {
      title: `${pageTitle} - 数字艺术藏品`,
      path: `/packages/models/model-generic-display/index?id=${collectionId}`,
      imageUrl: collectionInfo.creatorAvatar
    };
  },

  onShareTimeline() {
    const { pageTitle, collectionInfo } = this.data;
    return {
      title: `${pageTitle} - 数字艺术藏品`,
      imageUrl: collectionInfo.creatorAvatar
    };
  },

  // 加载收藏状态
  async _loadFavoriteStatus(collectionId) {
    if (!collectionId) return;
    try {
      const favorites = wx.getStorageSync('favorites') || {};
      this.setData({ isFavorite: !!favorites[collectionId] });
    } catch (error) {
      logger.warn('加载收藏状态失败:', error);
    }
  },

  // 计算模型框架位置
  _calculateModelFrame: function() {
    const info = wx.getWindowInfo();
    const windowWidth = info.windowWidth;
    const windowHeight = info.windowHeight;
    
    // 计算模型框架尺寸（与 scene-ready.js 保持一致）
    const frameWidth = windowWidth;
    const frameHeight = windowHeight * 0.5; // 调整高度比例
    
    logger.debug('Model frame calculated:', {
      width: frameWidth,
      height: frameHeight,
      windowWidth: windowWidth,
      windowHeight: windowHeight
    });
    
    // 这里可以添加更多框架计算逻辑
  },

  // 注意：已移除所有模型操作相关的功能按钮，仅保留展示功能

  // 预加载模型配置
  _preloadModelConfig() {
    const deviceInfo = wx.getDeviceInfo();
    const isHighPerformance = deviceInfo.platform === 'devtools' ||
                           deviceInfo.benchmarkLevel >= 0;

    // 动态调整渲染参数
    const optimizedConfig = {
      renderScale: isHighPerformance ? 1.0 : 0.8,
      antialias: isHighPerformance,
      fps: isHighPerformance ? 60 : 30,
      dpiScale: isHighPerformance ? 1.0 : 0.8,
      ambientLightIntensity: isHighPerformance ? 1.2 : 1.0,
      mainLightIntensity: isHighPerformance ? 3 : 2,
      fillLightIntensity: isHighPerformance ? 1.5 : 1.2,
      backLightIntensity: isHighPerformance ? 1 : 0.8
    };

    this.setData({
      modelConfig: {
        ...this.data.modelConfig,
        ...optimizedConfig
      }
    });

    logger.debug('模型配置已优化:', optimizedConfig);
  },

  // 优化模型加载流程（已移除假的进度模拟，使用真实下载进度）
  async _optimizedModelLoad() {
    const startTime = Date.now();

    try {
      const loadTime = Date.now() - startTime;
      logger.info('模型加载完成，耗时:', loadTime + 'ms');

      return { success: true, loadTime };
    } catch (error) {
      logger.error('模型加载失败:', error);
      return { success: false, error };
    }
  },

  // ==================== 现代国潮动画系统 ====================

  _initModernAnimations() {
    logger.debug('初始化现代国潮动画系统');

    // 初始化卡片进入动画
    this._initCardAnimations();

    // 初始化滚动动画
    this._initScrollAnimations();

    // 启动背景粒子动画
    this._startParticleAnimation();

    // 注意：已移除模型控制相关的功能
  },

  _initCardAnimations() {
    const animation = wx.createAnimation({
      duration: 800,
      timingFunction: 'ease-out-cubic'
    });

    // 卡片滑入动画
    animation.opacity(1).translateY(0).step();

    this.setData({
      cardAnimations: [{
        animationData: animation.export()
      }]
    });
  },

  _initScrollAnimations() {
    // 创建滚动动画对象
    this.scrollAnimations = wx.createAnimation({
      duration: 300,
      timingFunction: 'ease-out-cubic'
    });
  },

  _startParticleAnimation() {
    // 背景粒子动画由CSS处理
    this.setData({
      particlesActive: true
    });
  },

  // ==================== 讨论区功能 ====================
  
  // 初始化讨论区
  async _initDiscussionSection(modelId) {
    if (!modelId) return;
    
    try {
      // 获取当前用户信息
      await this._getCurrentUserInfo();
      
      // 加载评论列表
      await this._loadComments();
      
      logger.debug('讨论区初始化完成');
    } catch (error) {
      logger.error('讨论区初始化失败:', error);
    }
  },
  
  // 获取当前用户信息（使用新的认证系统）
  async _getCurrentUserInfo() {
    try {
      logger.debug('开始获取用户信息...');
      
      // 使用统一认证服务
      const user = await authService.getCurrentUser();
      
      if (user) {
        this.setData({
          userInfo: {
            avatar: user.avatarUrl || 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/avatars/default-avatar.jpg',
            nickname: user.nickName || '微信用户'
          },
          currentUserId: user._id,
          isAnonymous: user.isAnonymous || user.status === 'anonymous'
        });
        
        logger.debug('用户信息获取成功:', {
          userId: user._id,
          openId: user.openId ? user.openId.substring(0, 8) + '***' : 'unknown',
          nickname: user.nickName,
          isAnonymous: user.isAnonymous || user.status === 'anonymous'
        });
      } else {
        // 降级处理：使用匿名用户
        this.setData({
          userInfo: {
            avatar: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/avatars/anonymous-avatar.jpg',
            nickname: '匿名用户'
          },
          currentUserId: 'anonymous-fallback-' + Date.now(),
          isAnonymous: true
        });
        
        logger.warn('使用匿名用户降级方案');
      }
      
    } catch (error) {
      logger.error('获取用户信息失败:', error);
      
      // 紧急降级处理
      this.setData({
        userInfo: {
          avatar: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/avatars/default-avatar.jpg',
          nickname: '访客用户'
        },
        currentUserId: 'guest-' + Date.now(),
        isAnonymous: true
      });
    }
  },
  
  // 加载评论列表
  async _loadComments(reset = false) {
    if (!this.data.modelInfo || !this.data.modelInfo.id) return;
    
    const modelId = this.data.modelInfo.id;
    
    try {
      this.setData({ loading: true });
      
      // 构建查询条件
      const query = {
        modelId: modelId,
        pageSize: this.data.commentsPerPage,
        page: reset ? 1 : this.data.currentPage,
        sort: this.data.currentSort
      };
      
      // 调用云函数获取评论
      const result = await wx.cloud.callFunction({
        name: 'unified-api',
        data: {
          action: 'getComments',
          service: 'community',
          data: query
        }
      });
      
      if (result.result && result.result.success) {
        const { comments, total, hasMore } = result.result.data;
        
        // 处理评论数据，添加时间格式化等信息
        const processedComments = await this._processComments(comments);
        
        this.setData({
          comments: reset ? processedComments : [...this.data.comments, ...processedComments],
          totalComments: total || 0,
          hasMoreComments: hasMore || false,
          currentPage: reset ? 2 : this.data.currentPage + 1,
          loading: false
        });
        
        // 更新统计信息中的评论数
        this.setData({
          'collectionInfo.comments': total.toString()
        });
        
      } else {
        throw new Error('获取评论失败');
      }
      
    } catch (error) {
      logger.error('加载评论失败:', error);
      
      // 如果云函数失败，尝试直接查询数据库（降级方案）
      try {
        await this._loadCommentsDirectly(modelId, reset);
      } catch (dbError) {
        logger.error('直接数据库查询也失败:', dbError);
        this.setData({ loading: false });
        wx.showToast({
          title: '评论加载失败',
          icon: 'none'
        });
      }
    }
  },
  
  // 直接查询数据库（降级方案）
  async _loadCommentsDirectly(modelId, reset = false) {
    const db = wx.cloud.database();
    
    // 构建查询
    let query = db.collection('comments').where({
      modelId: modelId
    });
    
    // 添加排序
    if (this.data.currentSort === 'hot') {
      query = query.orderBy('likes', 'desc').orderBy('createTime', 'desc');
    } else {
      query = query.orderBy('createTime', 'desc');
    }
    
    // 添加分页
    const skip = reset ? 0 : (this.data.currentPage - 1) * this.data.commentsPerPage;
    query = query.skip(skip).limit(this.data.commentsPerPage);
    
    const result = await query.get();
    
    // 处理评论数据
    const processedComments = await this._processComments(result.data);
    
    // 获取总数
    const countResult = await db.collection('comments').where({
      modelId: modelId
    }).count();
    
    this.setData({
      comments: reset ? processedComments : [...this.data.comments, ...processedComments],
      totalComments: countResult.total || 0,
      hasMoreComments: result.data.length >= this.data.commentsPerPage,
      currentPage: reset ? 2 : this.data.currentPage + 1,
      loading: false
    });
    
    // 更新统计信息
    this.setData({
      'collectionInfo.comments': countResult.total.toString()
    });
  },
  
  // 处理评论数据
  async _processComments(comments) {
    const processedComments = [];

    for (let comment of comments) {
      const replies = await this._getReplies(comment._id);
      const timeAgo = this._getTimeAgo(comment.createTime);

      processedComments.push({
        ...comment,
        avatar: comment.avatar || comment.userAvatar || 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/avatars/default-avatar.jpg',
        username: comment.username || comment.userName || '匿名用户',
        timeAgo: timeAgo,
        replies: replies,
        replyCount: replies.length,
        showReplyInput: false,
        replyContent: '',
        canSubmitReply: false,
        isLiked: false
      });
    }

    return processedComments;
  },
  
  // 获取回复列表
  async _getReplies(commentId) {
    try {
      const db = wx.cloud.database();
      const result = await db.collection('replies')
        .where({
          commentId: commentId
        })
        .orderBy('createTime', 'desc')
        .limit(5) // 默认只加载前5条回复
        .get();
      
      // 处理回复数据
      return result.data.map(reply => ({
        ...reply,
        avatar: reply.avatar || reply.userAvatar || 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/avatars/default-avatar.jpg',
        username: reply.username || reply.userName || '匿名用户',
        timeAgo: this._getTimeAgo(reply.createTime),
        isLiked: false
      }));
      
    } catch (error) {
      logger.error('获取回复失败:', error);
      return [];
    }
  },
  
  // 计算提交按钮是否可用
  _updateCanSubmitComment() {
    const canSubmit = this.data.commentContent.trim().length > 0 && this.data.currentUserId;
    this.setData({
      canSubmitComment: canSubmit
    });
  },

  // 计算时间差
  _getTimeAgo(timestamp) {
    if (!timestamp) return '刚刚';

    const now = Date.now();
    let time;

    if (timestamp instanceof Date) {
      time = timestamp.getTime();
    } else if (timestamp && typeof timestamp === 'object' && timestamp.$date) {
      time = timestamp.$date;
    } else if (typeof timestamp === 'number') {
      time = timestamp;
    } else if (typeof timestamp === 'string') {
      time = new Date(timestamp).getTime();
    } else {
      return '刚刚';
    }

    const diff = now - time;

    if (diff < 0 || isNaN(diff)) return '刚刚';

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    const months = Math.floor(diff / 2592000000);

    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 30) return `${days}天前`;
    if (months < 12) return `${months}个月前`;
    return '1年前';
  },
  
  // 切换排序方式
  async switchSort(e) {
    const sort = e.currentTarget.dataset.sort;
    if (sort === this.data.currentSort) return;
    
    this.setData({
      currentSort: sort,
      currentPage: 1
    });
    
    await this._loadComments(true);
  },
  
  // 评论输入
  onCommentInput(e) {
    const value = e.detail.value;
    this.setData({
      commentContent: value
    });
    this._updateCanSubmitComment();
  },
  
  // 提交评论（使用增强的用户认证）
  async submitComment() {
    if (!this.data.canSubmitComment || !this.data.commentContent.trim()) return;
    
    try {
      // 重新获取最新的用户信息（确保身份正确）
      const currentUser = await authService.getCurrentUser();
      
      if (!currentUser || !currentUser._id) {
        wx.showToast({
          title: '用户身份验证失败，请重试',
          icon: 'none'
        });
        return;
      }

      // 检查用户状态
      if (currentUser.status === 'banned') {
        wx.showToast({
          title: '账号已被禁用，无法评论',
          icon: 'none'
        });
        return;
      }

      logger.debug('提交评论，用户信息:', {
        userId: currentUser._id,
        openId: currentUser.openId ? currentUser.openId.substring(0, 8) + '***' : 'unknown',
        nickname: currentUser.nickName,
        status: currentUser.status
      });
      
      const commentData = {
        modelId: this.data.modelInfo.id,
        content: this.data.commentContent.trim(),
        createTime: new Date()
      };
      
      // 调用云函数提交评论（云函数会自动获取用户信息）
      const result = await wx.cloud.callFunction({
        name: 'unified-api',
        data: {
          action: 'addComment',
          service: 'community',
          data: commentData
        }
      });
      
      if (result.result && result.result.success) {
        // 清空输入框
        this.setData({
          commentContent: '',
          canSubmitComment: false
        });
        
          // 刷新当前用户信息（可能需要更新状态）
        await this._getCurrentUserInfo();
        
        // 重新加载评论列表
        await this._loadComments(true);
        
        wx.showToast({
          title: '评论成功',
          icon: 'success'
        });
        
      } else {
        throw new Error('评论提交失败');
      }
      
    } catch (error) {
      logger.error('提交评论失败:', error);
      
      // 重新检查用户身份
      await this._getCurrentUserInfo();
      
      wx.showToast({
        title: error.message || '评论失败，请重试',
        icon: 'none'
      });
    }
  },
  
  // 切换回复输入框
  toggleReplyInput(e) {
    const commentId = e.currentTarget.dataset.id;
    const comments = this.data.comments.map(comment => {
      if (comment._id === commentId) {
        return {
          ...comment,
          showReplyInput: !comment.showReplyInput,
          replyContent: !comment.showReplyInput ? '' : comment.replyContent,
          canSubmitReply: false
        };
      }
      return {
        ...comment,
        showReplyInput: false
      };
    });
    
    this.setData({ comments });
  },
  
  // 回复输入
  onReplyInput(e) {
    const value = e.detail.value;
    const commentId = e.currentTarget.dataset.commentId;
    
    const comments = this.data.comments.map(comment => {
      if (comment._id === commentId) {
        return {
          ...comment,
          replyContent: value,
          canSubmitReply: value.trim().length > 0
        };
      }
      return comment;
    });
    
    this.setData({ comments });
  },
  
  // 提交回复
  async submitReply(e) {
    const commentId = e.currentTarget.dataset.commentId;
    const comment = this.data.comments.find(c => c._id === commentId);
    
    if (!comment || !comment.canSubmitReply || !comment.replyContent.trim()) return;
    
    try {
      const replyData = {
        commentId: commentId,
        modelId: this.data.modelInfo.id,
        userId: this.data.currentUserId,
        username: this.data.userInfo.nickname,
        avatar: this.data.userInfo.avatar,
        content: comment.replyContent.trim(),
        createTime: new Date(),
        updateTime: new Date(),
        likes: 0,
        timestamp: new Date().toISOString()
      };
      
      // 调用云函数提交回复
      const result = await wx.cloud.callFunction({
        name: 'unified-api',
        data: {
          action: 'addReply',
          service: 'community',
          data: {
            commentId: commentId,
            content: comment.replyContent.trim()
          }
        }
      });
      
      if (result.result && result.result.success) {
        // 更新评论状态
        const comments = this.data.comments.map(c => {
          if (c._id === commentId) {
            return {
              ...c,
              showReplyInput: false,
              replyContent: '',
              canSubmitReply: false,
              replyCount: c.replyCount + 1
            };
          }
          return c;
        });
        
        this.setData({ comments });
        
        // 重新加载该评论的回复
        await this._refreshCommentReplies(commentId);
        
        wx.showToast({
          title: '回复成功',
          icon: 'success'
        });
        
      } else {
        throw new Error('回复提交失败');
      }
      
    } catch (error) {
      logger.error('提交回复失败:', error);
      
      // 如果云函数失败，尝试直接写入数据库（降级方案）
      try {
        const db = wx.cloud.database();
        await db.collection('replies').add({
          data: replyData
        });
        
        // 更新评论状态
        const comments = this.data.comments.map(c => {
          if (c._id === commentId) {
            return {
              ...c,
              showReplyInput: false,
              replyContent: '',
              canSubmitReply: false,
              replyCount: c.replyCount + 1
            };
          }
          return c;
        });
        
        this.setData({ comments });
        
        // 重新加载该评论的回复
        await this._refreshCommentReplies(commentId);
        
        wx.showToast({
          title: '回复成功',
          icon: 'success'
        });
        
      } catch (dbError) {
        logger.error('直接写入回复也失败:', dbError);
        wx.showToast({
          title: '回复失败，请重试',
          icon: 'none'
        });
      }
    }
  },
  
  // 刷新评论回复
  async _refreshCommentReplies(commentId) {
    const replies = await this._getReplies(commentId);
    
    const comments = this.data.comments.map(comment => {
      if (comment._id === commentId) {
        return {
          ...comment,
          replies: replies
        };
      }
      return comment;
    });
    
    this.setData({ comments });
  },
  
  // 切换点赞状态
  async toggleLike(e) {
    const { id, type } = e.currentTarget.dataset;
    
    if (!this.data.currentUserId) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }
    
    try {
      // 调用云函数处理点赞
      const result = await wx.cloud.callFunction({
        name: 'unified-api',
        data: {
          action: 'toggleLike',
          service: 'community',
          data: {
            itemId: id,
            itemType: type
          }
        }
      });
      
      if (result.result && result.result.success) {
        // 更新本地状态
        if (type === 'comment') {
          const comments = this.data.comments.map(comment => {
            if (comment._id === id) {
              const newLikes = comment.isLiked ? 
                Math.max(0, (comment.likes || 0) - 1) : 
                (comment.likes || 0) + 1;
              return {
                ...comment,
                isLiked: !comment.isLiked,
                likes: newLikes
              };
            }
            return comment;
          });
          this.setData({ comments });
        }
        
      } else {
        throw new Error('点赞操作失败');
      }
      
    } catch (error) {
      logger.error('点赞操作失败:', error);
      wx.showToast({
        title: '操作失败，请重试',
        icon: 'none'
      });
    }
  },
  
  // 加载更多回复
  async loadMoreReplies(e) {
    const commentId = e.currentTarget.dataset.commentId;
    const comment = this.data.comments.find(c => c._id === commentId);
    
    if (!comment) return;
    
    try {
      // 加载更多回复
      const db = wx.cloud.database();
      const result = await db.collection('replies')
        .where({
          commentId: commentId
        })
        .orderBy('createTime', 'desc')
        .skip(comment.replies.length)
        .limit(10) // 每次加载10条
        .get();
      
      // 处理新回复
      const newReplies = result.data.map(reply => ({
        ...reply,
        timeAgo: this._getTimeAgo(reply.createTime),
        isLiked: false
      }));
      
      // 更新评论的回复列表
      const comments = this.data.comments.map(c => {
        if (c._id === commentId) {
          return {
            ...c,
            replies: [...c.replies, ...newReplies]
          };
        }
        return c;
      });
      
      this.setData({ comments });
      
    } catch (error) {
      logger.error('加载更多回复失败:', error);
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      });
    }
  },
  
  // 加载更多评论
  async loadMoreComments() {
    if (this.data.loading || !this.data.hasMoreComments) return;
    
    await this._loadComments(false);
  },

  // 注意：已移除模型控制相关的功能

  onUnload() {
    if (this.scene && typeof this.scene.destroy === 'function') {
      this.scene.destroy();
    }
  }
})
