// 藏品详情页面逻辑
const cloudDataManager = require('../../utils/cloudDataManager');
const cartManager = require('../../utils/cartManager');
const authService = require('../../services/authService');
const logger = require('../../utils/logger').createPageLogger('CollectionDetail');
const config = require('../../config/index.js');
const modelCache = require('../../utils/modelCache');

Page({
  data: {
    collection: {},           // 当前藏品数据
    isFavorite: false,        // 收藏状态
    collectionId: '',          // 藏品ID
    isInCart: false,           // 是否已在购物车
    cartCount: 0,              // 购物车数量

    // 页面状态
    pageState: 'loading',     // loading | success | error | empty
    errorMessage: '',
    modelPreviewError: false,
    modelPreviewErrorMessage: '',
    modelDebugVisible: false,
    modelDebugInfo: {
      collectionId: '',
      type: '',
      sourceModelPath: '',
      cloudModelUrl: '',
      tempFileURL: '',
      staticFallbackUrl: '',
      viewerModelPath: '',
      hasModelPreview: false,
      resolveStep: '',
      progress: 0,
      ready: false,
      loaded: false,
      error: '',
      lastEvent: ''
    },

    // 讨论区数据
    commentText: '',
    commentsList: [],
    hasMoreComments: true,
    currentPage: 1,
    pageSize: 10,

    // 用户信息
    userInfo: {
      avatar: '/assets/avatars/default-avatar.jpg',
      nickname: '访客用户'
    }
  },

  onLoad(options) {
    logger.debug('Collection detail page loaded with options:', options);
    
    try {
      // 验证并获取传递的藏品ID
      const collectionId = this._validateAndGetCollectionId(options);
      if (!collectionId) {
        this._handleInvalidCollectionId();
        return;
      }

      this.setData({
        collectionId,
        modelDebugVisible: options.debug === '1' || options.debug === 'true'
      });
      
      // 初始化用户服务并加载数据
      this._initializePage(collectionId);
      
    } catch (error) {
      logger.error('Error in onLoad', { error: error.message, options });
      this._handleInvalidCollectionId();
    }
  },

  /**
   * 初始化页面
   */
  async _initializePage(collectionId) {
    try {
      // 并行加载：用户服务 + 购物车 + 藏品详情
      const [, ,] = await Promise.all([
        authService.getCurrentUser().catch(e => logger.warn('用户初始化失败:', e)),
        Promise.resolve(this._loadCartStatus()),
        this._loadCollectionDetail(collectionId)
      ]);

    } catch (error) {
      logger.error('页面初始化失败:', error);
      this.setData({
        pageState: 'error',
        errorMessage: error.message || '加载失败，请重试'
      });
    }
  },

  onShow() {
    logger.debug('Collection detail page shown');
  },

  /**
   * 验证并获取藏品ID
   */
  _validateAndGetCollectionId(options) {
    if (!options || typeof options !== 'object') {
      logger.error('Invalid options object', { options });
      return null;
    }
    
    const collectionId = options.id;
    
    // 基本验证
    if (!collectionId) {
      logger.error('Collection ID is missing from options', { options });
      return null;
    }
    
    if (typeof collectionId !== 'string' || collectionId.trim().length === 0) {
      logger.error('Invalid collection ID format', { collectionId });
      return null;
    }
    
    // 安全检查：防止XSS攻击
    const safeId = collectionId.replace(/[<>"'&]/g, '');
    if (safeId !== collectionId) {
      logger.warn('Collection ID contained unsafe characters', { 
        original: collectionId, 
        sanitized: safeId 
      });
    }
    
    return safeId;
  },
  
  /**
   * 处理无效的藏品ID
   */
  _handleInvalidCollectionId() {
    logger.error('Invalid collection ID provided');
    
    wx.showModal({
      title: '藏品信息错误',
      content: '无法加载藏品信息，请返回重试',
      showCancel: false,
      confirmText: '返回',
      success: () => {
        wx.navigateBack();
      }
    });
  },
  
  /**
   * 加载藏品详情
   */
  async _loadCollectionDetail(collectionId) {
    try {
      this.setData({ pageState: 'loading' });

      const collection = await cloudDataManager.getCollectionById(collectionId);
      if (!collection) {
        this.setData({
          pageState: 'empty',
          errorMessage: '未找到该藏品'
        });
        return;
      }

      logger.debug('Loaded collection detail:', collection);

      // 先设置基本信息让页面快速展示
      this.setData({
        collection,
        pageState: 'success',
        modelPreviewError: false,
        modelPreviewErrorMessage: ''
      });

      wx.setNavigationBarTitle({
        title: collection.title || '藏品详情'
      });

      // 并行处理：模型路径解析 + 收藏状态 + 浏览记录 + 评论
      await Promise.all([
        this._prepareCollectionForDisplay(collection),
        this._loadFavoriteStatus(collectionId),
        this._recordCollectionView(collectionId),
        this._loadComments()
      ]);

    } catch (error) {
      logger.error('Failed to load collection detail:', error);
      this.setData({
        pageState: 'error',
        errorMessage: error.message || '加载失败，请重试'
      });
    }
  },

  /**
   * 规范化详情页展示资源。
   * XR-Frame 需要可访问的本地绝对路径或 HTTPS URL，不能直接消费 cloud:// 文件 ID。
   */
  async _prepareCollectionForDisplay(collection) {
    if (!collection) return;
    this._updateModelDebug({
      collectionId: this.data.collectionId,
      type: collection.type || '',
      sourceModelPath: collection.modelPath || '',
      cloudModelUrl: collection.cloudModelUrl || '',
      resolveStep: 'prepare-start'
    });

    if (collection.image && collection.image.startsWith('cloud://')) {
      try {
        const tempUrl = await this._getTempFileURL(collection.image);
        if (tempUrl) {
          collection.image = tempUrl;
        }
      } catch (e) {
        logger.warn('获取图片临时链接失败:', e);
      }
    }

    const viewerModelPath = await this._resolveViewerModelPath(collection);
    collection.viewerModelPath = viewerModelPath;
    collection.hasModelPreview = this._isModelCollection(collection) && !!viewerModelPath;
    this._updateModelDebug({
      viewerModelPath,
      hasModelPreview: collection.hasModelPreview,
      resolveStep: collection.hasModelPreview ? 'preview-ready' : 'no-preview'
    });
  },

  async _resolveViewerModelPath(collection) {
    const modelPath = collection.modelPath || collection.cloudModelUrl;
    if (!modelPath) {
      this._updateModelDebug({ resolveStep: 'missing-model-path' });
      return '';
    }

    // 本地路径直接返回
    if (modelPath.startsWith('/')) {
      this._updateModelDebug({ resolveStep: 'local-path' });
      return modelPath;
    }

    let remoteUrl = '';

    if (modelPath.startsWith('cloud://')) {
      // 优先尝试静态URL（跳过 getTempFileURL API 调用）
      const staticUrl = this._convertCloudPathToStaticUrl(modelPath);
      if (staticUrl) {
        remoteUrl = staticUrl;
        this._updateModelDebug({ staticFallbackUrl: staticUrl, resolveStep: 'static-url' });
      } else {
        // 降级到 getTempFileURL
        try {
          const tempUrl = await this._getTempFileURL(modelPath);
          if (tempUrl) {
            remoteUrl = this._normalizeModelUrl(tempUrl);
            this._updateModelDebug({ tempFileURL: remoteUrl, resolveStep: 'temp-url' });
          }
        } catch (error) {
          logger.warn('获取模型临时链接失败:', error);
        }

        // 最后降级到 cloudModelUrl
        if (!remoteUrl && collection.cloudModelUrl && /^https?:\/\//i.test(collection.cloudModelUrl)) {
          remoteUrl = this._normalizeModelUrl(collection.cloudModelUrl);
          this._updateModelDebug({ cloudModelUrl: remoteUrl, resolveStep: 'cloud-url-fallback' });
        }
      }
    } else if (/^https?:\/\//i.test(modelPath)) {
      remoteUrl = this._normalizeModelUrl(modelPath);
      this._updateModelDebug({ resolveStep: 'direct-http-url' });
    } else {
      this._updateModelDebug({ resolveStep: 'local-relative-path' });
      return `/${modelPath}`;
    }

    if (!remoteUrl) return '';

    // 下载到本地缓存加速后续加载
    try {
      const localPath = await modelCache.getLocalModelPath(remoteUrl);
      this._updateModelDebug({ resolveStep: localPath !== remoteUrl ? 'cached-local' : 'remote-url' });
      return localPath;
    } catch (e) {
      this._updateModelDebug({ resolveStep: 'remote-url-fallback' });
      return remoteUrl;
    }
  },

  _convertCloudPathToStaticUrl(cloudPath) {
    const match = /^cloud:\/\/[^/]+\/(.+)$/.exec(cloudPath || '');
    if (!match) {
      logger.warn('模型云存储路径格式不正确', { cloudPath });
      return '';
    }

    const filePath = match[1].replace(/^assets\/models\//, 'models/');
    const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
    return `https://${config.cloud.storage.domain}/${encodedPath}`;
  },

  _normalizeModelUrl(url) {
    return encodeURI(url).replace(/%25([0-9A-Fa-f]{2})/g, '%$1');
  },

  _isModelCollection(collection) {
    const type = String(collection.type || '').toLowerCase();
    return type === '3d' || type === '3d-model' || /\.(glb|gltf)(\?|#|$)/i.test(collection.modelPath || '');
  },

  _updateModelDebug(patch) {
    this.setData({
      modelDebugInfo: {
        ...this.data.modelDebugInfo,
        ...patch
      }
    });
  },

  toggleModelDebug() {
    this.setData({
      modelDebugVisible: !this.data.modelDebugVisible
    });
  },

  /**
   * 重试加载
   */
  retryLoad() {
    const { collectionId } = this.data;
    if (collectionId) {
      this._loadCollectionDetail(collectionId);
    }
  },

  /**
   * 获取云存储文件的临时访问链接
   */
  async _getTempFileURL(cloudPath) {
    try {
      const result = await wx.cloud.getTempFileURL({
        fileList: [cloudPath]
      });
      logger.debug('getTempFileURL result:', result);

      if (result.fileList && result.fileList.length > 0) {
        const fileInfo = result.fileList[0];
        if (fileInfo.errMsg) {
          this._updateModelDebug({
            error: fileInfo.errMsg,
            lastEvent: 'getTempFileURL.errMsg'
          });
        }
        if (fileInfo.tempFileURL) {
          return fileInfo.tempFileURL;
        }
      }
      return null;
    } catch (error) {
      logger.error('获取临时链接失败:', error);
      this._updateModelDebug({
        error: error.message || String(error),
        lastEvent: 'getTempFileURL.throw'
      });
      return null;
    }
  },

  /**
   * 加载收藏状态
   */
  async _loadFavoriteStatus(collectionId) {
    try {
      // 云端收藏状态（异步）
      if (cloudDataManager.isUsingCloud()) {
        // 云端会自动同步状态，这里主要处理本地状态
        const favorites = wx.getStorageSync('favorites') || {};
        const isFavorite = !!favorites[collectionId];
        this.setData({ isFavorite });
        logger.debug('Favorite status loaded from local cache:', isFavorite);
      } else {
        // 纯本地模式
        const favorites = wx.getStorageSync('favorites') || {};
        const isFavorite = !!favorites[collectionId];
        this.setData({ isFavorite });
        logger.debug('Favorite status loaded:', isFavorite);
      }
    } catch (error) {
      logger.error('Failed to load favorite status:', error);
    }
  },

  /**
   * 返回上一页
   */
  goBack() {
    wx.navigateBack();
  },

  /**
   * 切换收藏状态
   */
  async toggleFavorite() {
    const { collectionId } = this.data;

    try {
      const result = await cloudDataManager.toggleFavorite(collectionId);

      if (!result || !result.success) {
        throw new Error(result?.message || '操作失败')
      }

      const newIsFavorite = result.data.isFavorite;
      this.setData({ isFavorite: newIsFavorite });

      wx.showToast({
        title: newIsFavorite ? '已收藏' : '已取消收藏',
        icon: 'success',
        duration: 1000
      });

      logger.debug('Favorite status toggled:', newIsFavorite);

    } catch (error) {
      logger.error('Failed to toggle favorite:', error);
      wx.showToast({
        title: error.message || '操作失败',
        icon: 'error'
      });
    }
  },

  /**
   * 加载购物车状态
   */
  _loadCartStatus() {
    const { collectionId } = this.data
    if (collectionId) {
      this.setData({
        isInCart: cartManager.isInCart(collectionId),
        cartCount: cartManager.getCartCount()
      })
    }
  },

  /**
   * 加入购物车
   */
  addToCart() {
    const { collection, collectionId } = this.data

    if (!collection || !collectionId) {
      wx.showToast({
        title: '藏品信息加载中',
        icon: 'none'
      })
      return
    }

    const result = cartManager.addToCart(collection)

    if (result.success) {
      this.setData({
        isInCart: true,
        cartCount: cartManager.getCartCount()
      })

      wx.showToast({
        title: result.message,
        icon: 'success',
        duration: 1500
      })

      logger.info('加入购物车成功:', collection.title)
    } else {
      wx.showToast({
        title: result.message,
        icon: 'none'
      })
    }
  },

  /**
   * 跳转到购物车
   */
  goToCart() {
    wx.navigateTo({
      url: '/pages/cart/index'
    })
  },

  /**
   * 记录藏品查看
   */
  async _recordCollectionView(collectionId) {
    try {
      await cloudDataManager.recordView(collectionId, 'collection-detail');
    } catch (error) {
      logger.warn('Failed to record collection view:', error);
    }
  },

  /**
   * 分享藏品
   */
  shareCollection() {
    logger.debug('Share collection:', this.data.collectionId);
    wx.showToast({
      title: '分享功能已触发',
      icon: 'success'
    });
  },

  /**
   * 查看完整3D模型
   */
  viewFullModel() {
    const { collection } = this.data;
    if (collection.hasModelPreview) {
      const modelPath = collection.viewerModelPath || collection.cloudModelUrl || collection.modelPath;
      logger.debug('View full 3D model:', modelPath);

      const queryParams = [
        `modelPath=${encodeURIComponent(modelPath)}`,
        `title=${encodeURIComponent(collection.title || '未知模型')}`
      ].join('&');
      
      // 跳转到3D模型展示页面
      wx.navigateTo({
        url: `/packages/models/model-generic-display/index?${queryParams}`
      });
    } else {
      wx.showToast({
        title: '暂无可预览模型',
        icon: 'none'
      });
    }
  },

  /**
   * 3D模型准备就绪
   */
  handleModelReady(e) {
    logger.debug('3D model is ready', e.detail);
    this._updateModelDebug({
      ready: true,
      lastEvent: 'ready'
    });
  },

  handleModelProgress(e) {
    const progress = e.detail?.value?.progress || e.detail?.progress || 0;
    logger.debug('3D model loading progress', e.detail);
    this._updateModelDebug({
      progress,
      lastEvent: 'progress'
    });
  },

  /**
   * 3D模型加载完成
   */
  handleModelLoaded(e) {
    logger.debug('3D model loaded successfully', e.detail);
    this.setData({
      modelPreviewError: false,
      modelPreviewErrorMessage: ''
    });
    this._updateModelDebug({
      loaded: true,
      progress: 100,
      error: '',
      lastEvent: 'loaded'
    });
  },

  /**
   * 3D模型加载错误
   */
  handleModelError(e) {
    logger.error('3D model loading error', e.detail);
    const errorMessage = e.detail?.error || e.detail?.errorMsg || e.detail?.value?.error || JSON.stringify(e.detail || {});
    this.setData({
      modelPreviewError: true,
      modelPreviewErrorMessage: `模型预览加载失败：${errorMessage || '请查看调试信息'}`
    });
    this._updateModelDebug({
      error: errorMessage,
      lastEvent: 'error'
    });
    wx.showToast({
      title: '模型加载失败',
      icon: 'error'
    });
  },

  /**
   * 页面分享配置
   */
  onShareAppMessage() {
    const { collection } = this.data;
    return {
      title: `${collection.title} - 数字艺术藏品`,
      path: `/pages/collection-detail/index?id=${collection.id}`,
      imageUrl: collection.image
    };
  },

  /**
   * 用户分享到朋友圈
   */
  onShareTimeline() {
    const { collection } = this.data;
    return {
      title: `${collection.title} - 数字艺术藏品`,
      imageUrl: collection.image
    };
  },

  // ==================== 讨论区功能 ====================
  
  // 加载评论列表
  async _loadComments(refresh = false) {
    try {
      if (refresh) {
        this.setData({
          currentPage: 1,
          hasMoreComments: true
        });
      }
      
      // 获取藏品ID用于评论关联
      const collectionId = this.data.collectionId;
      if (!collectionId) {
        logger.warn('无法获取藏品ID，使用模拟数据');
        return this._loadMockComments(refresh);
      }
      
      // 使用用户服务加载评论
      const { currentPage, pageSize } = this.data;
      const result = await authService.getComments(
        collectionId,
        currentPage,
        pageSize,
        'latest'
      );
      
      if (result && result.comments) {
        // 处理评论数据
        const comments = result.comments.map(comment => ({
          id: comment._id || comment.id,
          userName: comment.username || comment.userName || '匿名用户',
          userAvatar: comment.avatar || comment.userAvatar || '/assets/avatars/default-avatar.jpg',
          content: comment.content,
          createdAt: comment.timeAgo || this._formatTime(comment.createTime),
          likeCount: comment.likes || comment.likeCount || 0,
          isLiked: comment.isLiked || false,
          replies: comment.replies || [],
          userLevel: comment.userLevel,
          isAnonymous: comment.isAnonymous || false,
          userId: comment.userId,
          openId: comment.openId
        }));
        
        this.setData({
          commentsList: refresh ? comments : [...this.data.commentsList, ...comments],
          hasMoreComments: result.hasMore,
          currentPage: currentPage + 1
        });
        
        logger.debug('评论加载成功', {
          count: comments.length,
          total: result.total,
          hasMore: result.hasMore
        });
      } else {
        // 如果用户服务失败，降级到模拟数据
        return this._loadMockComments(refresh);
      }
    } catch (error) {
      logger.error('加载评论失败:', error);
      // 降级到模拟数据
      return this._loadMockComments(refresh);
    }
  },
  
  // 加载模拟评论数据
  _loadMockComments(refresh = false) {
    const { currentPage, pageSize } = this.data;
    const start = (currentPage - 1) * pageSize;
    
    // 模拟评论数据
    const mockComments = [
      {
        id: 1,
        userName: '艺术爱好者',
        userAvatar: '/assets/avatars/avatar1.jpg',
        content: '这个藏品设计非常精美，细节处理得很好，特别是色彩的搭配，很有中国传统文化的韵味。',
        createdAt: '2小时前',
        likeCount: 12,
        isLiked: false,
        replies: [
          {
            id: 11,
            userName: '收藏家小王',
            userAvatar: '/assets/avatars/avatar2.jpg',
            content: '同感，这种传统文化的数字化呈现很有意义'
          },
          {
            id: 12,
            userName: '设计师李明',
            userAvatar: '/assets/avatars/avatar3.jpg',
            content: '藏品的构图和色彩都很有水准'
          }
        ]
      },
      {
        id: 2,
        userName: '数字艺术评论家',
        userAvatar: '/assets/avatars/avatar4.jpg',
        content: '这个数字藏品很好地将传统文化与现代技术结合，数字化还原了传统艺术的精髓。',
        createdAt: '3小时前',
        likeCount: 8,
        isLiked: false,
        replies: []
      },
      {
        id: 3,
        userName: '文化研究者',
        userAvatar: '/assets/avatars/avatar5.jpg',
        content: '希望看到更多这样的传统文化数字化作品，这对文化传承非常有意义。',
        createdAt: '5小时前',
        likeCount: 15,
        isLiked: true,
        replies: [
          {
            id: 31,
            userName: '策展人张三',
            userAvatar: '/assets/avatars/avatar6.jpg',
            content: '确实，数字化能让更多年轻人接触传统文化'
          }
        ]
      }
    ];
    
    // 模拟分页
    let newComments = [];
    let hasMore = false;
    
    if (start < mockComments.length) {
      newComments = mockComments.slice(start, start + pageSize);
      hasMore = start + pageSize < mockComments.length;
    }
    
    this.setData({
      commentsList: refresh ? newComments : [...this.data.commentsList, ...newComments],
      hasMoreComments: hasMore,
      currentPage: currentPage + 1
    });
  },
  
  // 加载评论的回复
  async _loadRepliesForComments(comments) {
    try {
      const db = wx.cloud.database();
      const repliesCollection = db.collection('replies');

      for (const comment of comments) {
        const repliesResult = await repliesCollection
          .where({
            commentId: comment.id
          })
          .orderBy('createTime', 'asc')
          .get();

        if (repliesResult && repliesResult.data) {
          const replies = repliesResult.data.map(reply => ({
            id: reply._id,
            userName: reply.username || '匿名用户',
            userAvatar: reply.avatar || '/assets/avatars/default-avatar.jpg',
            content: reply.content
          }));

          const commentIndex = this.data.commentsList.findIndex(c => c.id === comment.id);
          if (commentIndex !== -1) {
            this.setData({
              [`commentsList[${commentIndex}].replies`]: replies
            });
          }
        }
      }
    } catch (error) {
      logger.error('加载回复失败:', error);
    }
  },
  
  // 格式化时间戳
  _formatTime(timestamp) {
    if (!timestamp) return '未知时间';
    
    const now = Date.now();
    const diff = now - timestamp;
    
    if (diff < 60 * 1000) {
      return '刚刚';
    } else if (diff < 60 * 60 * 1000) {
      return `${Math.floor(diff / (60 * 1000))}分钟前`;
    } else if (diff < 24 * 60 * 60 * 1000) {
      return `${Math.floor(diff / (60 * 60 * 1000))}小时前`;
    } else if (diff < 7 * 24 * 60 * 60 * 1000) {
      return `${Math.floor(diff / (24 * 60 * 60 * 1000))}天前`;
    } else {
      const date = new Date(timestamp);
      return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
    }
  },
  
  // 评论输入处理
  onCommentInput(e) {
    this.setData({
      commentText: e.detail.value
    });
  },
  
  // 提交评论
  async submitComment() {
    const { commentText, collectionId } = this.data;
    
    if (!commentText.trim()) {
      wx.showToast({
        title: '请输入评论内容',
        icon: 'none'
      });
      return;
    }
    
    try {
      // 检查用户权限
      const hasPermission = await authService.checkPermission('comment');
      if (!hasPermission) {
        wx.showToast({
          title: '暂无评论权限',
          icon: 'none'
        });
        return;
      }
      
      // 显示加载状态
      wx.showLoading({
        title: '发布中...',
        mask: true
      });
      
      // 调用统一认证服务提交评论
      const result = await authService.submitComment(collectionId, commentText.trim());
      
      if (result.success) {
        // 创建新评论对象用于显示
        const currentUser = await authService.getCurrentUser();
        const newComment = {
          id: result.data.commentId,
          userName: result.data.username || currentUser.nickName,
          userAvatar: result.data.avatar || currentUser.avatarUrl,
          content: result.data.content,
          createdAt: '刚刚',
          likeCount: 0,
          isLiked: false,
          replies: [],
          userLevel: result.data.userLevel || currentUser.userLevel,
          isAnonymous: result.data.isAnonymous || false
        };
        
        // 添加到评论列表
        this.setData({
          commentsList: [newComment, ...this.data.commentsList],
          commentText: ''
        });
        
        wx.hideLoading();
        wx.showToast({
          title: '发布成功',
          icon: 'success'
        });
        
        logger.info('评论发布成功', {
          commentId: result.data.commentId,
          collectionId: collectionId
        });
        
      } else {
        throw new Error(result.error || '发布失败');
      }
      
    } catch (error) {
      logger.error('提交评论失败:', error);
      wx.hideLoading();
      wx.showToast({
        title: error.message || '发布失败，请重试',
        icon: 'none'
      });
    }
  },
  
  // 点赞评论
  async toggleLike(e) {
    const commentId = e.currentTarget.dataset.id;
    const { commentsList } = this.data;
    
    try {
      // 检查用户权限
      const hasPermission = await authService.checkPermission('like');
      if (!hasPermission) {
        wx.showToast({
          title: '暂无点赞权限',
          icon: 'none'
        });
        return;
      }
      
      // 找到目标评论
      const commentIndex = commentsList.findIndex(item => item.id === commentId);
      if (commentIndex === -1) return;
      
      // 保存当前状态用于回滚
      const isLiked = commentsList[commentIndex].isLiked;
      const likeCount = commentsList[commentIndex].likeCount || 0;
      
      // 乐观更新UI
      this.setData({
        [`commentsList[${commentIndex}].isLiked`]: !isLiked,
        [`commentsList[${commentIndex}].likeCount`]: isLiked ? likeCount - 1 : likeCount + 1
      });
      
      // 调用统一认证服务处理点赞
      const result = await authService.toggleLike(commentId);
      
      if (!result.success) {
        // 回滚UI状态
        this.setData({
          [`commentsList[${commentIndex}].isLiked`]: isLiked,
          [`commentsList[${commentIndex}].likeCount`]: likeCount
        });
        
        throw new Error(result.error || '点赞操作失败');
      }
      
      // 更新为服务器的实际状态
      if (result.data && typeof result.data.isLiked === 'boolean') {
        this.setData({
          [`commentsList[${commentIndex}].isLiked`]: result.data.isLiked,
          [`commentsList[${commentIndex}].likeCount`]: result.data.likeCount || (result.data.isLiked ? likeCount + 1 : likeCount - 1)
        });
      }
      
      logger.debug('点赞操作成功', {
        commentId: commentId,
        isLiked: result.data?.isLiked
      });
      
    } catch (error) {
      logger.error('点赞评论失败:', error);
      wx.showToast({
        title: error.message || '点赞失败，请重试',
        icon: 'none'
      });
    }
  },
  
  // 显示回复输入框
  showReplyInput(e) {
    const commentId = e.currentTarget.dataset.id;
    const { commentsList } = this.data;
    
    // 找到目标评论
    const commentIndex = commentsList.findIndex(item => item.id === commentId);
    if (commentIndex === -1) return;
    
    // 切换回复输入框显示状态
    this.setData({
      [`commentsList[${commentIndex}].showReplyInput`]: !commentsList[commentIndex].showReplyInput,
      [`commentsList[${commentIndex}].replyText`]: commentsList[commentIndex].replyText || ''
    });
  },
  
  // 回复输入处理
  onReplyInput(e) {
    const commentId = e.currentTarget.dataset.id;
    const replyText = e.detail.value;
    const { commentsList } = this.data;
    
    // 找到目标评论
    const commentIndex = commentsList.findIndex(item => item.id === commentId);
    if (commentIndex === -1) return;
    
    // 更新回复文本
    this.setData({
      [`commentsList[${commentIndex}].replyText`]: replyText
    });
  },
  
  // 提交回复
  async submitReply(e) {
    const commentId = e.currentTarget.dataset.id;
    const { commentsList } = this.data;

    const commentIndex = commentsList.findIndex(item => item.id === commentId);
    if (commentIndex === -1) return;

    const replyText = commentsList[commentIndex].replyText;
    if (!replyText || !replyText.trim()) {
      return;
    }

    try {
      wx.showLoading({ title: '回复中...', mask: true });

      const result = await authService.submitReply(commentId, replyText.trim());

      if (result && result.success) {
        const currentUser = await authService.getCurrentUser();
        const newReply = {
          id: result.data.replyId,
          userName: result.data.username || currentUser.nickName || '微信用户',
          userAvatar: result.data.avatar || currentUser.avatarUrl || '/assets/avatars/default-avatar.jpg',
          content: replyText.trim()
        };

        const replies = commentsList[commentIndex].replies || [];
        this.setData({
          [`commentsList[${commentIndex}].replies`]: [...replies, newReply],
          [`commentsList[${commentIndex}].showReplyInput`]: false,
          [`commentsList[${commentIndex}].replyText`]: ''
        });

        wx.hideLoading();
        wx.showToast({ title: '回复成功', icon: 'success' });
      } else {
        throw new Error((result && result.error) || '回复失败');
      }

    } catch (error) {
      logger.error('提交回复失败:', error);
      wx.hideLoading();
      wx.showToast({
        title: error.message || '回复失败，请重试',
        icon: 'none'
      });
    }
  },
  
  // 加载更多评论
  async loadMoreComments() {
    const { hasMoreComments, currentPage } = this.data;
    
    if (!hasMoreComments) {
      return;
    }
    
    try {
      // 显示加载状态
      wx.showLoading({
        title: '加载中...',
        mask: true
      });
      
      // 加载更多评论
      await this._loadComments();
      
      wx.hideLoading();
      
    } catch (error) {
      logger.error('加载更多评论失败:', error);
      wx.hideLoading();
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 页面卸载
   */
  onUnload() {
    logger.debug('Collection detail page unloaded');
  }
});
