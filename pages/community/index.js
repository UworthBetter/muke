// 引入云端资源配置和辅助工具
const cloudResources = require('../../config/cloudResources');
const collectionHelper = require('../../utils/collectionHelper');

// 社区页面逻辑 - Pinterest瀑布流
Page({
  data: {
    currentCategory: 'all',
    waterfallColumns: [[], []], // 默认两列瀑布流
    loading: false,
    hasMore: true,
    page: 1,
    pageSize: 10,
    allPosts: [], // 所有帖子数据
    filteredPosts: [] // 筛选后的帖子
  },

  onLoad: async function() {
    // 清除云服务缓存，确保使用最新的图片路径
    try {
      const cloudService = require('../../utils/services/cloudService');
      cloudService.clearCache();
      console.log('已清除云服务缓存');
    } catch (error) {
      console.warn('清除云服务缓存失败:', error);
    }
    
    const enablePreviewTest = wx.getStorageSync('enablePreviewTest') === true;
    if (enablePreviewTest) {
      console.log('开始测试collectionId预览图加载功能...');
      await this.testCollectionPreview();
    }
    
    await this.initPosts();
    this.calculateColumns();
  },

  // 初始化帖子数据
  initPosts: async function() {
    // 先尝试从云端获取数据
    await this.loadPostsFromCloud();
  },

  // 从云端加载帖子数据
  loadPostsFromCloud: async function() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'unified-api',
        data: {
          action: 'getPosts',
          service: 'community',
          data: {
            page: this.data.page,
            pageSize: this.data.pageSize
          }
        }
      });
      
      console.log('获取社区数据成功', res);
      
      if (res.result && res.result.success) {
        const posts = res.result.data || [];
        
        // 将云端数据格式转换为本地格式（异步处理图片URL）
        const formattedPosts = await Promise.all(posts.map(async post => {
          // 获取用户信息（如果帖子只有userId）
          let userInfo = {
            username: post.username || post.nickName,
            userAvatar: post.userAvatar
          };
          
          if (post.userId && !userInfo.username) {
            try {
              const userRes = await wx.cloud.callFunction({
                name: 'unified-api',
                data: {
                  action: 'getUserInfo',
                  service: 'users',
                  data: {
                    userId: post.userId
                  }
                }
              });
              
              if (userRes.result && userRes.result.success) {
                userInfo.username = userRes.result.data.nickName || '未知用户';
                userInfo.userAvatar = userRes.result.data.avatarUrl || cloudResources.images.defaultAvatar;
              }
            } catch (error) {
              console.warn('获取用户信息失败:', error);
              userInfo.username = '未知用户';
              userInfo.userAvatar = cloudResources.images.defaultAvatar;
            }
          }
          
          // 处理图片URL，优先使用collectionId获取正确的预览图
          let imageUrls = post.images || post.imageUrls || [];
          let processedImages = [];
          
          if (imageUrls.length > 0) {
            processedImages = await Promise.all(imageUrls.map(img => this._formatImageUrl(img)));
          } else if (post.collectionId) {
            // 如果没有图片URL但有collectionId，使用collectionHelper获取预览图
            try {
              // 生成多个可能的预览图路径
              const previewPaths = collectionHelper.generatePreviewPaths(post.collectionId);
              console.log(`为collectionId ${post.collectionId} 生成的预览图路径:`, previewPaths);
              
              // 尝试按优先级获取预览图
              let previewUrl = null;
              
              for (const path of previewPaths) {
                try {
                  const formattedUrl = await this._formatImageUrl(path);
                  previewUrl = formattedUrl;
                  console.log(`成功获取预览图: ${post.collectionId} => ${previewUrl}`);
                  break;
                } catch (pathError) {
                  console.warn(`路径无效，尝试下一个: ${path}`, pathError);
                  continue;
                }
              }
              
              // 如果所有路径都无效，使用默认预览图
              if (!previewUrl) {
                previewUrl = await this._formatImageUrl(cloudResources.images.collections.defaultPreview);
                console.warn(`所有路径都无效，使用默认预览图: ${post.collectionId}`);
              }
              
              processedImages = [previewUrl];
            } catch (error) {
              console.error(`获取预览图失败: ${post.collectionId}`, error);
              
              // 最终降级方案：使用默认预览图
              processedImages = [await this._formatImageUrl(cloudResources.images.collections.defaultPreview)];
            }
          }
          
          return {
            id: post._id,
            userAvatar: await this._formatImageUrl(userInfo.userAvatar, cloudResources.images.defaultAvatar),
            username: userInfo.username,
            timeAgo: post.postTime,
            title: post.title,
            content: post.content,
            images: processedImages,
            tags: post.tags || [],
            isLiked: false,
            likeCount: post.likeCount || post.likesCount || 0, // 兼容不同的点赞字段名
            commentCount: post.commentCount || post.commentsCount || 0, // 兼容不同的评论字段名
            viewCount: post.viewCount || 0,
            category: 'general'
          };
        }));
        
        this.setData({
          allPosts: formattedPosts,
          filteredPosts: formattedPosts,
          hasMore: res.result.hasMore || false
        });
        
        this.loadPosts();
      } else {
        console.warn('获取社区数据失败，使用模拟数据');
        this.loadMockData();
      }
    } catch (err) {
      console.error('获取社区数据出错', err);
      // 如果云端获取失败，使用模拟数据
      this.loadMockData();
    }
  },

  // 加载模拟数据（备用方案）
  loadMockData: async function() {
    const mockPosts = [
      {
        id: '1',
        userAvatar: cloudResources.images.defaultAvatar, // 使用云存储路径
        username: '数字艺术爱好者',
        timeAgo: '刚刚',
        level: '非遗守护者',
        title: '状元郎3D模型：传统文化的数字化重现',
        content: '今天入手了状元郎3D模型，这个作品精细还原了古代科举文化中金榜题名的荣耀时刻。模型细节丰富，从官帽到袍服都考据严谨，非常适合传统文化教育展示！',
        collectionId: 'zhuangyuanlang', // 使用collectionId而不是直接的图片路径
        images: [], // 不提供images，让系统通过collectionId加载预览图
        tags: ['状元郎', '3D模型', '传统文化'],
        isLiked: false,
        likeCount: 42,
        commentCount: 5,
        viewCount: 283,
        category: 'culture'
      },
      {
        id: '2',
        userAvatar: cloudResources.images.avatar2, // 使用云存储路径
        username: '宋韵文化工作室',
        timeAgo: '1小时前',
        level: '非遗传承师',
        title: '苏轼3D数字人：千年文豪的当代对话',
        content: '苏轼3D数字人项目已完成！这个作品不仅重现了北宋文豪的外形，更通过AI技术模拟了苏轼豁达洒脱的文人气质。历史形象根据历史记载和画作精确建模。',
        collectionId: 'sushi', // 使用collectionId而不是直接的图片路径
        images: [], // 不提供images，让系统通过collectionId加载预览图
        tags: ['苏轼', '3D数字人', '文化传承'],
        isLiked: false,
        likeCount: 56,
        commentCount: 8,
        viewCount: 342,
        category: 'ars'
      },
      {
        id: '3',
        userAvatar: cloudResources.images.avatar3, // 使用云存储路径
        username: '年画文化研究者',
        timeAgo: '8小时前',
        level: '非遗守护者',
        title: '年画门神：传统节庆艺术的数字化展示',
        content: '完成了年画门神的高清数字化复原，这个项目展现了传统民间艺术的精髓。通过现代数字技术，我们不仅保留了年画的鲜艳色彩和精细线条，更通过互动方式让观众了解年画背后的文化内涵。\n\n数字化亮点：\n• 高精度扫描：保留原作每一个细节\n• 色彩还原：重现年画特有的色彩风格\n• 交互展示：点击画中元素了解寓意\n• 文化解读：年画背后的民俗故事\n\n年画作为中国非物质文化遗产的重要组成部分，通过数字化手段让更多人了解这一传统艺术形式，是我们团队的荣幸和使命。',
        collectionId: 'nianhuamenshen', // 使用collectionId而不是直接的图片路径
        images: [], // 不提供images，让系统通过collectionId加载预览图
        tags: ['年画门神', '传统艺术', '数字化展示', '文化遗产'],
        isLiked: true,
        likeCount: 892,
        commentCount: 156,
        viewCount: 5678,
        category: 'festival'
      },
      {
        id: '4',
        userAvatar: cloudResources.images.avatar2, // 使用云存储路径
        username: '年画娃娃传承人',
        timeAgo: '1天前',
        level: '非遗传承师',
        title: '年画娃娃：民间吉祥寓意的现代诠释',
        content: '年画娃娃是中国传统民俗艺术中的经典形象，象征着人们对美好生活的向往和祝福。这次我们团队将传统的年画娃娃形象与现代数字技术相结合，创造出了既保留传统韵味又符合现代审美的数字艺术品。\n\n创作过程：\n• 深入研究：走访多地了解不同地区的年画娃娃风格\n• 传统工艺：学习原始年画的制作工艺和色彩配方\n• 数字转译：将传统绘画技法转化为数字艺术语言\n• 创新应用：开发基于年画娃娃的互动体验\n\n我们希望通过这种数字化方式，让年画娃娃这一传统艺术形式在新时代焕发新的生命力，让更多年轻人了解并喜爱中国传统文化。',
        collectionId: 'nianhuawawa', // 使用collectionId而不是直接的图片路径
        images: [], // 不提供images，让系统通过collectionId加载预览图
        tags: ['年画娃娃', '民间艺术', '数字创新', '吉祥文化'],
        isLiked: false,
        likeCount: 789,
        commentCount: 125,
        viewCount: 4567,
        category: 'culture'
      },
      {
        id: '5',
        userAvatar: cloudResources.images.avatar2, // 使用云存储路径
        username: '数字建模工程师',
        timeAgo: '12小时前',
        level: '技术专家',
        title: '3D建模技术分享：传统文物的数字化挑战',
        content: '作为一个专业3D建模师，我想分享一下在数字化传统文化过程中遇到的技术挑战和解决方案。\n\n主要挑战：\n• 历史准确性：如何平衡艺术加工与历史真实\n• 细节还原：古代服饰、建筑纹样的复杂度处理\n• 性能优化：在移动端流畅展示3D模型\n• 文化内涵：不仅仅是外形，更要体现文化精神\n\n在制作「状元郎」和「苏轼」3D模型的过程中，我们团队攻克了很多技术难关。希望我的经验能对其他从事传统文化数字化工作的朋友有所帮助！欢迎大家交流讨论。',
        collectionId: '', // 没有collectionId
        images: [], // 没有图片
        tags: ['3D建模', '技术分享', '文物保护', '数字技术'],
        isLiked: false,
        likeCount: 389,
        commentCount: 67,
        viewCount: 2890,
        category: 'tutorial'
      },
      {
        id: '6',
        userAvatar: cloudResources.images.avatar3, // 使用云存储路径
        username: '七夕文化学者',
        timeAgo: '1天前',
        level: '非遗守护者',
        title: '七夕星河AR：牛郎织女故事的沉浸式体验',
        content: '运用空间计算和AR技术，我们重现了牛郎织女的经典爱情传说。用户可以在夜空中看到虚拟的星河，参与鹊桥相会的互动场景，感受传统文化中浪漫情感的数字化表达。\n\n技术实现：\n• 基于我们成熟的3D建模技术，星河场景采用程序化生成\n• 人物形象参考唐代绘画风格，保持历史准确性\n• 互动系统结合了AI对话功能，让故事更加生动\n• 支持多人同时参与，增加社交互动性\n\n这个项目展示了如何将传统爱情故事与现代3D技术完美结合，创造出让年轻人喜爱的文化体验。',
        collectionId: 'qixi', // 自定义collectionId
        images: [], // 不提供images，让系统通过collectionId加载预览图
        tags: ['七夕节', 'AR星河', '传统爱情故事', '数字化文化'],
        isLiked: false,
        likeCount: 445,
        commentCount: 67,
        viewCount: 2987,
        category: 'festival'
      },
      {
        id: '7',
        userAvatar: cloudResources.images.defaultAvatar, // 使用云存储路径
        username: '非遗传承学生',
        timeAgo: '1天前',
        level: '文化学习者',
        title: '请教：传统节庆数字化如何更好地吸引年轻人？',
        content: '作为一名非遗文化的学习者和传承者，我一直在思考如何让传统节庆通过数字化手段更好地被年轻人接受和喜爱。特别是在看到「状元郎」和「苏轼」这些3D模型后，我有了新的思考：\n\n• 什么样的数字技术最能打动年轻群体？3D模型、VR还是AI互动？\n• 如何在保持传统精髓的同时增加现代趣味？\n• 像「状元郎」这样的3D模型是否比传统展示更有吸引力？\n• 有什么成功的案例可以参考学习？\n\n最近体验了几个数字化项目，感觉3D技术的代入感特别强，但担心会过度娱乐化传统文化。想请教各位前辈的建议！',
        collectionId: '', // 没有collectionId
        images: [], // 没有图片
        tags: ['传承讨论', '节庆数字化', '青年参与', '非遗创新'],
        isLiked: false,
        likeCount: 234,
        commentCount: 89,
        viewCount: 1678,
        category: 'discussion'
      }
    ];

    // 异步处理所有头像URL，使用云存储临时URL机制
    const processedMockPosts = await Promise.all(mockPosts.map(async post => {
      // 处理头像
      const processedUserAvatar = await this._formatImageUrl(post.userAvatar, cloudResources.images.collections.defaultPreview);
      
      // 处理图片 - 优先使用collectionId
      let processedImages = [];
      
      // 如果没有图片URL但有collectionId，使用collectionHelper获取预览图
      if (!post.images || post.images.length === 0) {
        if (post.collectionId) {
          // 使用collectionHelper获取预览图
          try {
            // 生成多个可能的预览图路径
            const previewPaths = collectionHelper.generatePreviewPaths(post.collectionId);
            console.log(`[模拟数据] 为collectionId ${post.collectionId} 生成的预览图路径:`, previewPaths);
            
            // 尝试按优先级获取预览图
            let previewUrl = null;
            
            for (const path of previewPaths) {
              try {
                const formattedUrl = await this._formatImageUrl(path);
                previewUrl = formattedUrl;
                console.log(`[模拟数据] 成功获取预览图: ${post.collectionId} => ${previewUrl}`);
                break;
              } catch (pathError) {
                console.warn(`[模拟数据] 路径无效，尝试下一个: ${path}`, pathError);
                continue;
              }
            }
            
            // 如果所有路径都无效，使用默认预览图
            if (!previewUrl) {
              previewUrl = await this._formatImageUrl(cloudResources.images.collections.defaultPreview);
              console.warn(`[模拟数据] 所有路径都无效，使用默认预览图: ${post.collectionId}`);
            }
            
            processedImages = [previewUrl];
          } catch (error) {
            console.error(`[模拟数据] 获取预览图失败: ${post.collectionId}`, error);
            
            // 最终降级方案：使用默认预览图
            processedImages = [await this._formatImageUrl(cloudResources.images.collections.defaultPreview)];
          }
        }
      } else {
        // 如果有图片URL，直接处理
        processedImages = await Promise.all(post.images.map(img => this._formatImageUrl(img, cloudResources.images.collections.defaultPreview)));
      }
      
      return {
        ...post,
        userAvatar: processedUserAvatar,
        images: processedImages
      };
    }));

    this.setData({
      allPosts: processedMockPosts,
      filteredPosts: processedMockPosts
    });

    this.loadPosts();
  },

  // 计算瀑布流列数
  calculateColumns: function() {
    const screenWidth = wx.getSystemInfoSync().windowWidth;
    const columnWidth = 345; // 每列的rpx宽度
    const columnCount = Math.floor(screenWidth / (columnWidth / 2));
    const finalColumnCount = Math.min(Math.max(columnCount, 2), 3); // 2-3列

    const newColumns = Array(finalColumnCount).fill(null).map(() => []);

    this.setData({
      waterfallColumns: newColumns
    });
  },

  // 切换分类
  switchCategory: function(e) {
    const category = e.currentTarget.dataset.category;
    this.setData({
      currentCategory: category,
      page: 1,
      hasMore: true
    });

    this.filterPosts();
  },

  // 筛选帖子
  filterPosts: function() {
    const { allPosts, currentCategory } = this.data;
    let filtered = allPosts;

    if (currentCategory !== 'all') {
      filtered = allPosts.filter(post => post.category === currentCategory);
    }

    this.setData({
      filteredPosts: filtered,
      waterfallColumns: this.data.waterfallColumns.map(() => [])
    });

    this.loadPosts();
  },

  // 加载帖子到瀑布流
  loadPosts: function() {
    this.setData({ loading: true });

    // 模拟加载延迟
    setTimeout(() => {
      const { filteredPosts, page, pageSize, waterfallColumns } = this.data;
      const startIndex = (page - 1) * pageSize;
      const endIndex = startIndex + pageSize;
      const postsToLoad = filteredPosts.slice(startIndex, endIndex);

      if (postsToLoad.length === 0) {
        this.setData({
          loading: false,
          hasMore: false
        });
        return;
      }

      // 分配到各列（高度最低的列优先分配）
      const newColumns = [...waterfallColumns];
      const columnHeights = newColumns.map(() => 0);

      postsToLoad.forEach(post => {
        const minHeight = Math.min(...columnHeights);
        const targetColumn = columnHeights.indexOf(minHeight);

        newColumns[targetColumn].push(post);
        columnHeights[targetColumn] += this.calculateCardHeight(post);
      });

      this.setData({
        waterfallColumns: newColumns,
        loading: false,
        page: page + 1,
        hasMore: endIndex < filteredPosts.length
      });
    }, 800);
  },

  // 计算卡片高度（估算）
  calculateCardHeight: function(post) {
    let height = 200; // 基础高度

    if (post.title) height += 80;
    if (post.content) height += Math.min(post.content.length * 2, 300);
    if (post.images && post.images.length > 0) {
      height += post.images.length * 150;
    }
    if (post.tags && post.tags.length > 0) {
      height += 50;
    }

    return height;
  },

  // 更新帖子的点赞状态
  updatePostLikeStatus: function(postId, isLiked) {
    const newColumns = this.data.waterfallColumns.map(column =>
      column.map(post => {
        if (post.id === postId) {
          return {
            ...post,
            isLiked: isLiked,
            likeCount: isLiked ? post.likeCount + 1 : post.likeCount - 1
          };
        }
        return post;
      })
    );

    const newAllPosts = this.data.allPosts.map(post => {
      if (post.id === postId) {
        return {
          ...post,
          isLiked: isLiked,
          likeCount: isLiked ? post.likeCount + 1 : post.likeCount - 1
        };
      }
      return post;
    });

    this.setData({
      waterfallColumns: newColumns,
      allPosts: newAllPosts
    });
  },

  // 点赞功能
  toggleLike: function(e) {
    const postId = e.currentTarget.dataset.id;
    const post = this.data.allPosts.find(p => p.id === postId);

    if (post) {
      this.updatePostLikeStatus(postId, !post.isLiked);

      // 触觉反馈
      wx.vibrateShort({
        type: 'light'
      });
    }
  },

  // 图片加载完成
  onImageLoad: function(e) {
    // 图片加载完成后的处理
    const { cardId, index } = e.currentTarget.dataset;
    console.log('图片加载完成:', cardId, index);
  },

  // 图片加载失败
  onImageError: function(e) {
    const { cardId, index } = e.currentTarget.dataset;
    console.log('图片加载失败:', cardId, index);
  },

  // 头像加载失败处理
  onAvatarError: async function(e) {
    const { id } = e.currentTarget.dataset;
    console.log('头像加载失败:', id);
    
    // 直接使用默认头像（现在是静态托管URL）
    const defaultAvatarUrl = cloudResources.images.defaultAvatar;
    this._updatePostAvatar(id, defaultAvatarUrl);
    console.log('头像加载失败，已替换为默认头像:', defaultAvatarUrl);
  },

  // 更新帖子头像URL
  _updatePostAvatar: function(postId, newAvatarUrl) {
    const newColumns = this.data.waterfallColumns.map(column =>
      column.map(post => {
        if (post.id === postId) {
          return {
            ...post,
            userAvatar: newAvatarUrl
          };
        }
        return post;
      })
    );

    const newAllPosts = this.data.allPosts.map(post => {
      if (post.id === postId) {
        return {
          ...post,
          userAvatar: newAvatarUrl
        };
      }
      return post;
    });

    const newFilteredPosts = this.data.filteredPosts.map(post => {
      if (post.id === postId) {
        return {
          ...post,
          userAvatar: newAvatarUrl
        };
      }
      return post;
    });

    this.setData({
      waterfallColumns: newColumns,
      allPosts: newAllPosts,
      filteredPosts: newFilteredPosts
    });
  },

  // 跳转到帖子详情
  goToPostDetail: function(e) {
    const postId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/post-detail/index?id=${postId}`
    });
  },

  // 跳转到发布页面
  goToPublish: function() {
    this._needRefresh = true;
    wx.navigateTo({
      url: '/pages/publish/index'
    });
  },

  // 显示筛选
  showFilter: function() {
    wx.showToast({
      title: '可切换上方栏目筛选',
      icon: 'none'
    });
  },

  // 触底加载更多
  onReachBottom: function() {
    if (!this.data.loading && this.data.hasMore) {
      this.loadPosts();
    }
  },

  // 下拉刷新
  onPullDownRefresh: function() {
    this.setData({
      page: 1,
      hasMore: true,
      waterfallColumns: this.data.waterfallColumns.map(() => [])
    });

    this.loadPosts();
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 1000);
  },

  // 页面显示
  onShow: function() {
    // 从发布页返回时刷新帖子列表
    if (this._needRefresh) {
      this._needRefresh = false;
      this.setData({
        page: 1,
        hasMore: true,
        waterfallColumns: this.data.waterfallColumns.map(() => [])
      });
      this.loadPostsFromCloud();
    }
  },

  // 测试collectionId预览图加载功能
  testCollectionPreview: async function() {
    console.log('=== 测试collectionId预览图加载功能 ===');
    
    const testCollectionIds = ['nianhuamenshen', 'nianhuawawa', 'zhuangyuanlang', 'sushi', 'qixi'];
    
    for (const collectionId of testCollectionIds) {
      console.log(`\n测试 collectionId: ${collectionId}`);
      
      // 生成预览图路径
      const previewPaths = collectionHelper.generatePreviewPaths(collectionId);
      console.log('生成的预览图路径:', previewPaths);
      
      // 尝试获取预览图
      let previewUrl = null;
      
      for (const path of previewPaths) {
        try {
          const formattedUrl = await this._formatImageUrl(path);
          previewUrl = formattedUrl;
          console.log(`成功获取预览图: ${collectionId} => ${previewUrl}`);
          break;
        } catch (pathError) {
          console.warn(`路径无效，尝试下一个: ${path}`, pathError);
          continue;
        }
      }
      
      if (!previewUrl) {
        previewUrl = await this._formatImageUrl(cloudResources.images.collections.defaultPreview);
        console.warn(`所有路径都无效，使用默认预览图: ${collectionId} => ${previewUrl}`);
      }
    }
    
    console.log('=== 测试完成 ===');
  },

  /**
   * 格式化图片URL - 处理云存储路径，参考模型预览图实现
   * 特别优化头像加载逻辑，确保default-avatar.jpg使用临时URL机制
   */
  async _formatImageUrl(imagePath, defaultImage) {
    if (!imagePath) {
      // 默认图片也需要通过临时URL机制处理
      if (defaultImage && defaultImage.startsWith('cloud://')) {
        try {
          const cloudService = require('../../utils/services/cloudService');
          const tempUrl = await cloudService.getTempFileURL(
            defaultImage, 
            cloudResources.images.collections.defaultPreview
          );
          console.log('默认头像临时URL获取成功:', defaultImage, '=>', tempUrl);
          return tempUrl;
        } catch (error) {
          console.warn('获取默认头像临时链接失败:', error);
          // 使用静态托管URL作为最终降级方案
          return cloudResources.images.collections.defaultPreview;
        }
      }
      return defaultImage || cloudResources.images.collections.defaultPreview;
    }
    
    // 如果已经是完整URL，直接返回
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }
    
    // 如果是云存储路径，使用云服务获取临时URL（特别处理头像）
    if (imagePath.startsWith('cloud://')) {
      try {
        const cloudService = require('../../utils/services/cloudService');
        
        // 为不同类型的图片提供不同的降级URL
        let fallbackUrl = defaultImage || cloudResources.images.collections.defaultPreview;
        
        // 特殊处理头像，使用专门的降级头像
        if (imagePath.includes('avatar')) {
          fallbackUrl = cloudResources.images.collections.defaultPreview;
        }
        
        const tempUrl = await cloudService.getTempFileURL(imagePath, fallbackUrl);
        
        // 特殊标记：记录详细信息以便调试
        if (imagePath.includes('avatar') || imagePath.includes('default-avatar')) {
          console.log('头像临时URL获取成功:', imagePath, '=>', tempUrl);
        } else if (imagePath.includes('nianhuamenshen') || imagePath.includes('nianhuawawa')) {
          console.log('年画图片临时URL获取成功:', imagePath, '=>', tempUrl);
        } else {
          console.log('云存储图片临时URL获取成功:', imagePath, '=>', tempUrl);
        }
        
        return tempUrl;
      } catch (error) {
        console.warn('获取云存储图片临时链接失败:', error);
        
        // 使用默认图片作为降级方案
        return defaultImage || cloudResources.images.collections.defaultPreview;
      }
    }
    
    // 如果是相对路径，添加云基础URL
    if (imagePath.startsWith('/')) {
      return `${cloudResources.CLOUD_BASE_URL}${imagePath}`;
    }
    
    // 其他情况直接返回原始路径
    return imagePath;
  }
});
