// 帖子详情页面逻辑
Page({
  data: {
    postId: '',
    post: {},
    comments: [],
    sortType: 'hot',
    commentText: '',
    replyingTo: '',
    replyingToId: '',
    hasMoreComments: true,
    loadingComments: false,
    showEmoji: false,
    showKeyboard: false,
    emojiList: ['😊', '😂', '❤️', '👍', '🔥', '💯', '🎉', '🤔', '😭', '👀', '💪', '✨', '🌟', '💖', '🎨', '🔮']
  },

  onLoad: function(options) {
    const postId = options.id;
    this.setData({ postId });
    this.loadPostDetail(postId);
    this.loadComments();
  },

  // 加载帖子详情
  loadPostDetail: function(postId) {
    // 模拟帖子数据
    const mockPost = {
      id: postId,
      userAvatar: '/assets/temp/avatar1.png',
      username: '数字收藏家小王',
      postTime: '2024年1月15日 14:30',
      title: '我的第一个数字藏品收藏',
      content: '今天终于入手了梦寐以求的数字艺术品！这个设计真的太惊艳了，细节处理得非常到位。\n\n作为一个刚入门的数字收藏爱好者，我想分享一些心得体会。首先，选择平台非常重要，一定要选择正规、有保障的平台。其次，要了解作品的创作背景和艺术价值，这不仅能帮助我们做出更好的选择，也能让收藏更有意义。\n\n这个作品我最喜欢的是它的创新性设计，将传统艺术元素与现代数字技术完美融合。每一个细节都经过精心打磨，从色彩搭配到线条处理都体现了创作者的匠心独运。\n\n数字藏品不仅是一种投资，更是对艺术创作的支持和认可。希望我的分享能帮助到更多刚入门的朋友！',
      images: [
        '/assets/temp/collection1.jpg',
        '/assets/temp/collection2.jpg',
        '/assets/temp/collection3.jpg'
      ],
      tags: ['数字艺术', '新手收藏', '心得分享'],
      isLiked: false,
      isFollowing: false,
      likeCount: 128,
      commentCount: 45,
      viewCount: 1456
    };

    this.setData({ post: mockPost });
  },

  // 加载评论
  loadComments: function() {
    this.setData({ loadingComments: true });

    // 模拟评论数据
    const mockComments = [
      {
        id: '1',
        userAvatar: '/assets/temp/avatar2.png',
        username: '艺术鉴赏师',
        timeAgo: '1小时前',
        content: '这个藏品确实很有特色！设计师的用心程度可见一斑。特别是色彩搭配，既传统又现代。',
        isLiked: true,
        likeCount: 23,
        replies: [
          {
            id: '1-1',
            username: '数字收藏家小王',
            replyTo: '艺术鉴赏师',
            content: '谢谢专业的点评！我也特别喜欢色彩处理的部分。',
            timeAgo: '30分钟前'
          },
          {
            id: '1-2',
            username: '创作者小李',
            replyTo: '艺术鉴赏师',
            content: '这是我最用心的一次创作，感谢大家的认可和支持。',
            timeAgo: '15分钟前'
          }
        ]
      },
      {
        id: '2',
        userAvatar: '/assets/temp/avatar3.png',
        username: '收藏小白',
        timeAgo: '2小时前',
        content: '请问这个藏品是在哪里购买的？新手想了解一下渠道和注意事项。',
        isLiked: false,
        likeCount: 8,
        replies: [
          {
            id: '2-1',
            username: '数字收藏家小王',
            replyTo: '收藏小白',
            content: '是在官方平台购买的，新手建议选择正规平台，注意查看发行方资质和作品版权信息。',
            timeAgo: '1小时前'
          }
        ]
      },
      {
        id: '3',
        userAvatar: '/assets/temp/avatar4.png',
        username: '资深藏家',
        timeAgo: '3小时前',
        content: '作为一个从事数字收藏多年的老玩家，想提醒新人几点：1. 不要盲目追热点 2. 关注作品的艺术价值 3. 长期持有心态很重要 4. 注意信息安全。楼主的分享很有价值！',
        isLiked: true,
        likeCount: 45,
        replies: []
      }
    ];

    setTimeout(() => {
      this.setData({
        comments: mockComments,
        loadingComments: false
      });
    }, 800);
  },

  // 切换关注
  toggleFollow: function() {
    const post = this.data.post;
    this.setData({
      post: {
        ...post,
        isFollowing: !post.isFollowing
      }
    });

    wx.showToast({
      title: post.isFollowing ? '已取消关注' : '关注成功',
      icon: 'success'
    });
  },

  // 切换点赞
  toggleLike: function() {
    const post = this.data.post;
    this.setData({
      post: {
        ...post,
        isLiked: !post.isLiked,
        likeCount: post.isLiked ? post.likeCount - 1 : post.likeCount + 1
      }
    });

    // 触觉反馈
    wx.vibrateShort({
      type: 'light'
    });
  },

  // 切换评论点赞
  toggleCommentLike: function(e) {
    const commentId = e.currentTarget.dataset.id;
    const comments = this.data.comments.map(comment => {
      if (comment.id === commentId) {
        return {
          ...comment,
          isLiked: !comment.isLiked,
          likeCount: comment.isLiked ? comment.likeCount - 1 : comment.likeCount + 1
        };
      }
      return comment;
    });

    this.setData({ comments });
  },

  // 返回上一页
  goBack: function() {
    wx.navigateBack({
      delta: 1
    });
  },

  // 显示更多操作
  showMore: function() {
    const { post } = this.data;
    wx.showActionSheet({
      itemList: [
        '分享给好友',
        '保存图片',
        '复制链接',
        '举报内容',
        post.isFollowing ? '取消关注' : '关注作者'
      ],
      success: (res) => {
        switch(res.tapIndex) {
          case 0:
            this.sharePost();
            break;
          case 1:
            this.saveImages();
            break;
          case 2:
            this.copyLink();
            break;
          case 3:
            this.reportContent();
            break;
          case 4:
            this.toggleFollow();
            break;
        }
      }
    });
  },

  // 分享帖子
  sharePost: function() {
    const { post } = this.data;
    wx.showShareMenu({
      withShareTicket: true,
      success: function(res) {
        console.log('分享成功:', res);
      }
    });
  },

  // 保存图片
  saveImages: function() {
    const { post } = this.data;
    if (!post.images || post.images.length === 0) {
      wx.showToast({
        title: '暂无图片可保存',
        icon: 'none'
      });
      return;
    }

    wx.showActionSheet({
      itemList: post.images.map((_, index) => `保存第${index + 1}张图片`),
      success: (res) => {
        const imageIndex = res.tapIndex;
        wx.downloadFile({
          url: post.images[imageIndex],
          success: (res) => {
            wx.saveImageToPhotosAlbum({
              filePath: res.tempFilePath,
              success: () => {
                wx.showToast({
                  title: '保存成功',
                  icon: 'success'
                });
              },
              fail: () => {
                wx.showToast({
                  title: '保存失败，请检查权限',
                  icon: 'none'
                });
              }
            });
          },
          fail: () => {
            wx.showToast({
              title: '下载失败',
              icon: 'none'
            });
          }
        });
      }
    });
  },

  // 复制链接
  copyLink: function() {
    const { postId } = this.data;
    const link = `pages/post-detail/index?id=${postId}`;

    wx.setClipboardData({
      data: link,
      success: () => {
        wx.showToast({
          title: '链接已复制',
          icon: 'success'
        });
      }
    });
  },

  // 举报内容
  reportContent: function() {
    wx.showActionSheet({
      itemList: ['垃圾广告', '色情低俗', '政治敏感', '人身攻击', '侵权内容'],
      success: (res) => {
        const reasons = ['垃圾广告', '色情低俗', '政治敏感', '人身攻击', '侵权内容'];
        const reason = reasons[res.tapIndex];

        wx.showModal({
          title: '举报确认',
          content: `确定要举报此内容为"${reason}"吗？`,
          success: (modalRes) => {
            if (modalRes.confirm) {
              wx.showToast({
                title: '举报成功，感谢反馈',
                icon: 'success'
              });
            }
          }
        });
      }
    });
  },

  // 切换评论排序
  changeSort: function(e) {
    const sortType = e.currentTarget.dataset.type;
    this.setData({ sortType });
    this.loadComments(); // 重新加载评论
  },

  // 回复评论
  replyComment: function(e) {
    const commentId = e.currentTarget.dataset.id;
    const username = e.currentTarget.dataset.name;
    this.setData({
      replyingTo: username,
      replyingToId: commentId,
      commentText: `@${username} `,
      showEmoji: false
    });
  },

  // 评论输入
  onCommentInput: function(e) {
    this.setData({
      commentText: e.detail.value
    });
  },

  // 发送评论
  sendComment: function() {
    const commentText = this.data.commentText.trim();
    if (!commentText) return;

    // 创建新评论对象
    const newComment = {
      id: Date.now().toString(),
      userAvatar: '/assets/temp/current-user.png',
      username: '我',
      timeAgo: '刚刚',
      content: commentText,
      isLiked: false,
      likeCount: 0,
      replies: []
    };

    this.setData({
      comments: [newComment, ...this.data.comments],
      commentText: '',
      replyingTo: '',
      replyingToId: '',
      showEmoji: false,
      'post.commentCount': this.data.post.commentCount + 1
    });

    wx.showToast({
      title: '评论成功',
      icon: 'success'
    });

    // 触觉反馈
    wx.vibrateShort({
      type: 'light'
    });
  },

  // 切换emoji选择器
  toggleEmoji: function() {
    this.setData({
      showEmoji: !this.data.showEmoji
    });
  },

  // 选择emoji
  selectEmoji: function(e) {
    const emoji = e.currentTarget.dataset.emoji;
    this.setData({
      commentText: this.data.commentText + emoji,
      showEmoji: false
    });
  },

  // 预览图片
  previewImage: function(e) {
    const urls = e.currentTarget.dataset.urls;
    const current = e.currentTarget.dataset.current;

    wx.previewImage({
      current: current,
      urls: urls,
      showmenu: true,
      enableLongPress: true,
      success: function() {
        // 预览成功后的触觉反馈
        wx.vibrateShort({
          type: 'light'
        });
      }
    });
  },

  // 图片加载完成
  onImageLoad: function() {
    // 图片加载完成后的处理
  },

  // 加载更多评论
  loadMoreComments: function() {
    if (this.data.loadingComments || !this.data.hasMoreComments) return;

    this.setData({ loadingComments: true });

    // 模拟加载更多评论
    setTimeout(() => {
      const moreComments = [
        {
          id: Date.now().toString(),
          userAvatar: '/assets/temp/avatar' + Math.floor(Math.random() * 5) + '.png',
          username: '用户' + Math.floor(Math.random() * 100),
          timeAgo: '3小时前',
          content: '这是新加载的评论内容，感谢大家的分享！',
          isLiked: false,
          likeCount: 0,
          replies: []
        }
      ];

      this.setData({
        comments: [...this.data.comments, ...moreComments],
        loadingComments: false,
        hasMoreComments: false // 模拟没有更多评论
      });
    }, 1000);
  },

  // 页面显示
  onShow: function() {
    // 页面显示时的处理
  },

  // 页面隐藏
  onHide: function() {
    // 页面隐藏时的处理
  },

  // 页面卸载
  onUnload: function() {
    // 页面卸载时的清理
  }
});