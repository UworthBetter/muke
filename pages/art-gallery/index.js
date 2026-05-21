// 藏品页面 - 云端数据模式（使用真实云端数据）
const collectionAPI = require('../../src/services/api/collection.js');
const navigation = require('../../utils/navigation.js');
const logger = require('../../utils/logger').createPageLogger('ArtGallery');
const modelCache = require('../../utils/modelCache');
const config = require('../../config/index.js');
const cloudResources = require('../../config/cloudResources');

Page({
  data: {
    // 页面数据
    collections: [],           // 藏品列表数据
    leftColumnCollections: [], // 左列藏品数据
    rightColumnCollections: [], // 右列藏品数据
    currentTab: 'all',        // 当前标签页
    searchText: '',           // 搜索文本
    searchSuggestions: [],    // 搜索建议
    sortOptions: ['最新发布', '价格从低到高', '价格从高到低', '热门程度'],
    sortIndex: 0,             // 排序选项索引
    currentPage: 1,           // 当前页码
    pageSize: 12,             // 每页显示数量
    hasMore: true,            // 是否有更多数据
    loadingMore: false,       // 是否正在加载更多
    totalCount: 0             // 总藏品数量
  },

  onLoad(options) {
    logger.info('页面加载');
    
    // 初始化页面数据
    this._initPageData();
  },

  onShow() {
    logger.info('页面显示');
  },

  onReady() {
    logger.info('页面准备完成');
  },

  /**
   * 初始化页面数据 - 云端数据模式
   */
  async _initPageData() {
    try {
      logger.info('初始化藏品页面（云端数据模式）');
      
      // 加载第一页数据
      await this._loadCollections();
      
      // 记录页面访问（云端模式）
      await this._recordPageView();
      
    } catch (error) {
      logger.error('初始化页面数据失败', error);
      wx.showToast({
        title: '数据加载失败',
        icon: 'error'
      });
    }
  },

  /**
   * 加载藏品数据 - 云端数据模式
   */
  async _loadCollections(reset = false) {
    if (this.data.loadingMore) return;
    
    this.setData({ loadingMore: true });
    
    try {
      const page = reset ? 1 : this.data.currentPage;
      
      // 构建查询参数
      const filters = {
        type: this.data.currentTab === 'all' ? undefined : this.data.currentTab,
        keyword: this.data.searchText.trim() || undefined,
        sortBy: this._getSortField(),
        sortOrder: this._getSortOrder()
      };
      
      // 从API服务获取数据
      const result = await collectionAPI.getPaginatedCollections(
        page,
        this.data.pageSize,
        filters
      );
      
      if (!result) {
        throw new Error('数据加载失败');
      }
      
      const collections = result.list || [];
      const pagination = result.pagination || {};
      
      // 批量获取云存储文件的临时URL
      const tempFileMap = await collectionAPI.batchGetTempFileURL(collections);
      
      if (Object.keys(tempFileMap).length > 0) {
        logger.info('云存储文件临时URL获取完成', {
          successCount: Object.keys(tempFileMap).length,
          totalCount: collections.length
        });
      }
      
      // 转换云端数据格式为前端需要的格式
      const formattedCollections = collections.map(item => {
        return collectionAPI.formatCollectionData(item, tempFileMap);
      });
      
      // 将数据分割为左右两列（错开式瀑布流）
      const leftColumn = [];
      const rightColumn = [];
      
      formattedCollections.forEach((item, index) => {
        // 验证数据完整性
        if (!item.id) {
          logger.warn('藏品数据缺少ID字段', { item, index });
        }
        
        // 交替分配到左右列
        if (leftColumn.length <= rightColumn.length) {
          leftColumn.push(item);
        } else {
          rightColumn.push(item);
        }
      });
      
      logger.debug('数据分割完成', {
        totalItems: formattedCollections.length,
        leftColumnCount: leftColumn.length,
        rightColumnCount: rightColumn.length
      });
      
      if (reset || page === 1) {
        // 重置数据
        this.setData({
          collections: formattedCollections,
          leftColumnCollections: leftColumn,
          rightColumnCollections: rightColumn,
          currentPage: 1,
          hasMore: pagination.hasNext !== false,
          totalCount: pagination.total || 0
        });
      } else {
        // 追加数据
        this.setData({
          collections: [...this.data.collections, ...formattedCollections],
          leftColumnCollections: [...this.data.leftColumnCollections, ...leftColumn],
          rightColumnCollections: [...this.data.rightColumnCollections, ...rightColumn],
          currentPage: page,
          hasMore: pagination.hasNext !== false
        });
      }
      
      logger.info('藏品数据加载成功', {
        page: page,
        count: formattedCollections.length,
        total: pagination.total,
        hasMore: pagination.hasNext,
        source: '云端数据'
      });

      // 后台预加载当前页3D模型文件
      this._preloadModelFiles(formattedCollections);

    } catch (error) {
      logger.error('加载藏品数据失败', error);
      wx.showToast({
        title: '加载失败',
        icon: 'error'
      });
    } finally {
      this.setData({ loadingMore: false });
    }
  },

  /**
   * 获取排序字段
   */
  _getSortField() {
    const sortMap = {
      0: 'createTime',    // 最新发布
      1: 'priceValue',     // 价格从低到高
      2: 'priceValue',     // 价格从高到低
      3: 'createTime'      // 热门程度（暂时用创建时间）
    };
    return sortMap[this.data.sortIndex] || 'createTime';
  },

  /**
   * 转换云端数据格式为前端需要的格式
   */
  _formatCloudCollection(cloudItem, tempFileMap = {}) {
    // 处理图片路径：将云存储路径转换为可访问的URL
    let imageUrl = cloudItem.previewPath || cloudItem.image || 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/default-preview.jpg';

    // 如果是云存储路径，优先使用临时链接
    if (imageUrl.startsWith('cloud://')) {
      logger.debug('处理云存储图片路径', { originalPath: imageUrl });

      // 优先使用临时URL
      if (tempFileMap[imageUrl] && tempFileMap[imageUrl].trim() !== '') {
        imageUrl = tempFileMap[imageUrl];
        logger.debug('使用临时URL', { tempURL: imageUrl });
      } else {
        // 如果没有临时URL，使用默认图片
        logger.warn('云存储文件无临时链接，使用默认图片', { cloudPath: imageUrl });
        imageUrl = 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/default-preview.jpg';
      }
    }
    
    // 云端数据字段映射
    return {
      id: cloudItem._id || cloudItem.id,
      type: cloudItem.type || '3d',
      title: cloudItem.name || cloudItem.title,
      creator: cloudItem.creator || '云端数据',
      image: imageUrl,
      priceLabel: '特色藏品',
      priceValue: '云端珍藏',
      modelPath: cloudItem.modelPath,
      description: cloudItem.description || '云端3D模型藏品',
      author: cloudItem.author || '云端数据',
      tags: cloudItem.tags || ['3D', '云端'],
      createTime: cloudItem.createTime || new Date().toISOString(),
      fileSize: cloudItem.fileSize || '未知大小'
    };
  },

  /**
   * 获取排序方向
   */
  _getSortOrder() {
    return this.data.sortIndex === 1 ? 'asc' : 'desc';
  },



  /**
   * 切换标签页
   */
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    logger.debug('切换标签', { from: this.data.currentTab, to: tab });
    
    this.setData({ currentTab: tab });
    this._loadCollections(true);
  },

  /**
   * 排序选项变化
   */
  onSortChange(e) {
    const index = e.detail.value;
    logger.debug('排序变化', { from: this.data.sortIndex, to: index });
    
    this.setData({ sortIndex: index });
    this._loadCollections(true);
  },

  /**
   * 搜索事件
   */
  onSearch(e) {
    const keyword = e.detail.value;
    logger.debug('执行搜索', { keyword });
    
    this.setData({ searchText: keyword });
    this._loadCollections(true);
    
    // 更新搜索建议
    this._updateSearchSuggestions(keyword);
  },

  /**
   * 搜索文本变化
   */
  onSearchChange(e) {
    const keyword = e.detail.value;
    this.setData({ searchText: keyword });
    
    // 实时更新搜索建议
    this._updateSearchSuggestions(keyword);
  },

  /**
   * 清空搜索
   */
  onSearchClear() {
    logger.debug('清空搜索');
    
    this.setData({ 
      searchText: '',
      searchSuggestions: [] 
    });
    this._loadCollections(true);
  },

  /**
   * 更新搜索建议
   */
  _updateSearchSuggestions(keyword) {
    if (!keyword.trim()) {
      this.setData({ searchSuggestions: [] });
      return;
    }
    
    // 获取搜索建议（基于标题和标签）
    const suggestions = [];
    
    // 使用当前页面数据获取建议（避免额外请求）
    const currentCollections = [...this.data.leftColumnCollections, ...this.data.rightColumnCollections];
    
    // 标题匹配
    currentCollections.forEach(item => {
      if (item.title && item.title.includes(keyword) && !suggestions.includes(item.title)) {
        suggestions.push(item.title);
      }
    });
    
    // 标签匹配
    currentCollections.forEach(item => {
      if (item.tags) {
        item.tags.forEach(tag => {
          if (tag.includes(keyword) && !suggestions.includes(tag)) {
            suggestions.push(tag);
          }
        });
      }
    });
    
    this.setData({ 
      searchSuggestions: suggestions.slice(0, 5) // 最多显示5个建议
    });
  },

  /**
   * 加载更多藏品
   */
  loadMoreCollections() {
    if (!this.data.hasMore || this.data.loadingMore) return;
    
    const nextPage = this.data.currentPage + 1;
    this.setData({ currentPage: nextPage });
    
    this._loadCollections(false);
  },



  /**
   * 卡片展开状态变化
   */
  onCardExpandChange(e) {
    const { collectionId, isExpanded } = e.detail;
    logger.debug('Card expand changed', { collectionId, isExpanded });
  },

  /**
   * 卡片分享事件
   */
  onCardShare(e) {
    const { collectionId, collection } = e.detail;
    logger.debug('Card share', { collectionId });
    
    // 触发小程序分享功能
    wx.showShareMenu({
      withShareTicket: true
    });
    
    wx.showToast({
      title: '请使用右上角分享',
      icon: 'none',
      duration: 1500
    });
  },

  /**
   * 显示更多筛选选项
   */
  showMoreFilters() {
    wx.showToast({
      title: '可使用分类和排序筛选',
      icon: 'none',
      duration: 1500
    });
  },

  /**
   * 查看全部藏品
   */
  viewAll() {
    logger.debug('查看全部藏品');
    
    this.setData({ 
      currentTab: 'all',
      searchText: '',
      sortIndex: 0
    });
    
    this._loadCollections(true);
  },

  /**
   * 卡片点击事件 - 跳转到藏品详情页
   */
  onCardTap(e) {
    try {
      // 增强错误处理，检查事件对象和数据集
      if (!e || !e.detail) {
        logger.error('Invalid event object received in onCardTap', { event: e });
        this._showErrorToast('事件数据错误，请重试');
        return;
      }
      
      const { collectionId, collection } = e.detail;
      logger.debug('Card tap event received', { collectionId, collection });
      
      // 验证藏品ID的有效性
      if (!this._validateCollectionId(collectionId)) {
        logger.error('Invalid collection ID', { collectionId });
        this._showErrorToast('藏品信息无效，请重试');
        return;
      }
      
      // 验证藏品数据完整性
      if (!this._validateCollectionData(collection)) {
        logger.warn('Collection data validation failed', { collectionId, collection });
        // 继续执行，但使用备用数据
      }
      
      // 使用统一的导航工具进行跳转
      this._navigateToModelDisplay(collectionId, collection);
      
    } catch (error) {
      logger.error('Error in onCardTap', { 
        error: error.message, 
        stack: error.stack,
        event: e 
      });
      this._showErrorToast('点击事件处理失败');
    }
  },

  /**
   * 验证藏品ID的有效性
   */
  _validateCollectionId(collectionId) {
    if (!collectionId || typeof collectionId !== 'string') {
      return false;
    }
    
    // 检查ID格式（基本验证）
    if (collectionId.trim().length === 0) {
      return false;
    }
    
    // 检查ID是否在有效藏品列表中
    const collections = [...this.data.leftColumnCollections, ...this.data.rightColumnCollections];
    const isValid = collections.some(item => item.id === collectionId);
    
    if (!isValid) {
      logger.warn('Collection ID not found in current data', { collectionId });
    }
    
    return isValid;
  },
  
  /**
   * 验证藏品数据的完整性
   */
  _validateCollectionData(collection) {
    if (!collection || typeof collection !== 'object') {
      return false;
    }
    
    const requiredFields = ['id', 'title', 'image', 'type'];
    const missingFields = requiredFields.filter(field => !collection[field]);
    
    if (missingFields.length > 0) {
      logger.warn('Collection data missing required fields', { 
        collectionId: collection.id,
        missingFields 
      });
      return false;
    }
    
    return true;
  },
  
  /**
   * 跳转到模型展示页面 - 直接展示模型
   */
  _navigateToModelDisplay(collectionId, collection) {
    try {
      logger.info('跳转到模型展示页面', { collectionId });
      
      // 构建模型展示页面参数
      const params = {
        id: collectionId,
        title: collection.title || '未知藏品',
        type: collection.type || 'model',
        description: collection.description || '这是一个精美的数字藏品',
        author: collection.creator || collection.author || '未知艺术家'
      };
      
      // 添加模型路径参数（如果藏品有模型路径）
      if (collection.modelPath) {
        params.modelPath = collection.modelPath;
      }
      
      // 添加价格相关参数
      if (collection.price) {
        params.price = collection.price;
      }
      
      if (collection.priceLabel) {
        params.priceLabel = collection.priceLabel;
      }
      
      // 使用统一的导航工具跳转到模型展示页面
      navigation.navigateToModelDisplay(params);
      
      logger.info('成功跳转到模型展示页面', { collectionId });
      
    } catch (error) {
      logger.error('跳转模型展示页面失败', { 
        error: error.message, 
        collectionId 
      });
      
      this._showErrorToast('页面跳转失败，请重试');
    }
  },
  
  /**
   * 记录页面访问 - 云端模式
   */
  async _recordPageView() {
    try {
      logger.info('藏品页面访问记录（云端模式）');
      // 云端模式下可以记录页面访问统计
      // 这里可以添加云端统计逻辑
    } catch (error) {
      logger.warn('记录页面访问失败', error);
    }
  },
  
  /**
   * 显示错误提示
   */
  _showErrorToast(message) {
    wx.showToast({
      title: message,
      icon: 'error',
      duration: 2000
    });
  },
  
  /**
   * 将云存储路径转换为可访问的URL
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

      // 使用云端资源配置中的基础URL
      const cloudDomain = cloudResources.CLOUD_BASE_URL.replace('https://', '');

      // 构建云存储访问URL
      const staticUrl = `https://${cloudDomain}/${filePath}`;

      logger.debug('云存储路径转换成功', {
        original: cloudPath,
        staticUrl: staticUrl,
        filePath: filePath
      });

      return staticUrl;

    } catch (error) {
      logger.error('云存储路径转换失败', { error: error.message, cloudPath });
      return null;
    }
  },

  /**
   * 从事件对象中尝试获取藏品ID（备用方案）
   */
  _getCollectionIdFromEvent(e) {
    try {
      // 尝试从不同的事件属性中获取藏品ID
      if (e.detail && e.detail.collectionId) {
        return e.detail.collectionId;
      }
      
      if (e.target && e.target.dataset && e.target.dataset.id) {
        return e.target.dataset.id;
      }
      
      // 尝试从页面数据中推断
      const collections = [...this.data.leftColumnCollections, ...this.data.rightColumnCollections];
      if (collections.length > 0) {
        // 返回第一个藏品的ID作为备用
        return collections[0].id;
      }
      
      return null;
    } catch (error) {
      logger.error('Error in _getCollectionIdFromEvent', error);
      return null;
    }
  },

  /**
   * 页面分享配置
   */
  onShareAppMessage() {
    return {
      title: '数字艺术藏品馆 - 探索独特的数字艺术世界',
      path: '/pages/art-gallery/index',
      imageUrl: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/share-cover.jpg'
    };
  },

  /**
   * 用户分享到朋友圈
   */
  onShareTimeline() {
    return {
      title: '数字艺术藏品馆 - 探索独特的数字艺术世界',
      imageUrl: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/share-cover.jpg'
    };
  },

  /**
   * 后台预加载3D模型文件
   * 当用户浏览画廊时，提前下载模型到本地缓存
   */
  _preloadModelFiles(collections) {
    if (!collections || !collections.length) return;

    collections.forEach(item => {
      if (!item.modelPath) return;

      let preloadUrl = '';

      if (item.modelPath.startsWith('cloud://')) {
        preloadUrl = config.resolveCloudModelUrl(item.modelPath);
      } else if (/^https?:\/\//i.test(item.modelPath)) {
        preloadUrl = item.modelPath;
      }

      if (preloadUrl) {
        modelCache.preloadModel(preloadUrl);
      }
    });

    logger.debug('已触发模型预加载', { count: collections.length });
  }
})
