// 帖子详情页面逻辑
const unifiedService = require('../../utils/services/unifiedService')
const logger = require('../../utils/logger').createPageLogger('PostDetail')

// 时间格式化：将 Date/serverDate 转为 "X分钟前" 等
function formatTimeAgo(date) {
  if (!date) return ''
  const now = Date.now()
  const d = date instanceof Date ? date.getTime() : new Date(date).getTime()
  const diff = Math.max(0, now - d)
  const seconds = Math.floor(diff / 1000)
  if (seconds < 60) return '刚刚'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}分钟前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}小时前`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}天前`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}个月前`
  return `${Math.floor(months / 12)}年前`
}

// 将云端帖子数据映射为页面数据
function mapPostData(cloudPost) {
  return {
    id: cloudPost._id,
    userId: cloudPost.userId || '',
    userAvatar: cloudPost.userAvatar || 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/temp/avatar1.png',
    username: cloudPost.username || '微信用户',
    postTime: formatTimeAgo(cloudPost.createTime),
    title: cloudPost.title || '',
    content: cloudPost.content || '',
    images: cloudPost.images || [],
    tags: cloudPost.tags || [],
    isLiked: cloudPost.isLiked || false,
    isFollowing: cloudPost.isFollowing || false,
    likeCount: cloudPost.likeCount || 0,
    commentCount: cloudPost.commentCount || 0,
    viewCount: cloudPost.viewCount || 0
  }
}

// 将云端评论数据映射为页面格式
function mapCommentData(cloudComment) {
  return {
    id: cloudComment._id,
    userId: cloudComment.userId || '',
    userAvatar: cloudComment.avatar || cloudComment.userAvatar || 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/temp/avatar2.png',
    username: cloudComment.username || '微信用户',
    timeAgo: formatTimeAgo(cloudComment.createTime),
    content: cloudComment.content || '',
    isLiked: cloudComment._isLiked || false,
    likeCount: cloudComment.likeCount || 0,
    replyCount: cloudComment.replyCount || 0,
    replies: [] // 回复需要单独加载
  }
}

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
    isLoading: true,
    errorMsg: '',
    commentPage: 1,
    pageSize: 10,
    isSubmitting: false,
    canSend: false,
    emojiList: ['😊', '😂', '❤️', '👍', '🔥', '💯', '🎉', '🤔', '😭', '👀', '💪', '✨', '🌟', '💖', '🎨', '🔮']
  },

  onLoad: function(options) {
    const postId = options.id
    if (!postId) {
      this.setData({ isLoading: false, errorMsg: '帖子不存在' })
      return
    }
    this.setData({ postId })
    this.loadPostDetail(postId)
    this.loadComments()
  },

  // 加载帖子详情 - 从云端获取真实数据
  loadPostDetail: function(postId) {
    this.setData({ isLoading: true, errorMsg: '' })

    unifiedService.getPostById(postId).then(result => {
      if (result.success && result.data) {
        const post = mapPostData(result.data)
        this.setData({ post, isLoading: false })
      } else {
        this.setData({ isLoading: false, errorMsg: '帖子不存在或已被删除' })
      }
    }).catch(error => {
      logger.error('加载帖子详情失败:', error)
      this.setData({ isLoading: false, errorMsg: '加载失败，请稍后重试' })
    })
  },

  // 加载评论 - 从comments集合分页加载
  loadComments: function(reset) {
    if (this.data.loadingComments) return

    const page = reset ? 1 : this.data.commentPage
    this.setData({ loadingComments: true })

    unifiedService.getComments(this.data.postId, {
      page,
      pageSize: this.data.pageSize,
      sort: this.data.sortType === 'hot' ? 'hot' : 'latest'
    }).then(result => {
      if (result.success) {
        const cloudComments = result.data.comments || []
        const newComments = cloudComments.map(mapCommentData)
        const hasMore = result.data.hasMore || false

        this.setData({
          comments: reset ? newComments : [...this.data.comments, ...newComments],
          hasMoreComments: hasMore,
          commentPage: page + 1,
          loadingComments: false
        })
      } else {
        this.setData({ loadingComments: false })
      }
    }).catch(error => {
      logger.error('加载评论失败:', error)
      this.setData({ loadingComments: false })
    })
  },

  // 切换关注 - 写入user_follows集合
  toggleFollow: function() {
    const post = this.data.post
    if (!post.userId) return

    // 乐观更新
    this.setData({
      'post.isFollowing': !post.isFollowing
    })

    unifiedService.toggleFollow(post.userId).then(result => {
      if (result.success) {
        this.setData({ 'post.isFollowing': result.data.isFollowing })
        wx.showToast({
          title: result.data.isFollowing ? '关注成功' : '已取消关注',
          icon: 'success'
        })
      }
    }).catch(error => {
      logger.error('切换关注失败:', error)
      // 回滚
      this.setData({ 'post.isFollowing': post.isFollowing })
      wx.showToast({ title: '操作失败', icon: 'none' })
    })
  },

  // 切换点赞 - 写入user_likes集合
  toggleLike: function() {
    const post = this.data.post
    const wasLiked = post.isLiked
    const wasCount = post.likeCount

    // 乐观更新
    this.setData({
      'post.isLiked': !wasLiked,
      'post.likeCount': wasLiked ? wasCount - 1 : wasCount + 1
    })

    wx.vibrateShort({ type: 'light' })

    unifiedService.togglePostLike(this.data.postId).then(result => {
      if (result.success) {
        this.setData({ 'post.isLiked': result.data.isLiked })
      }
    }).catch(error => {
      logger.error('切换点赞失败:', error)
      // 回滚
      this.setData({
        'post.isLiked': wasLiked,
        'post.likeCount': wasCount
      })
      wx.showToast({ title: '操作失败', icon: 'none' })
    })
  },

  // 切换评论点赞
  toggleCommentLike: function(e) {
    const commentId = e.currentTarget.dataset.id
    const comments = this.data.comments.map(comment => {
      if (comment.id === commentId) {
        const wasLiked = comment.isLiked
        // 乐观更新
        return {
          ...comment,
          isLiked: !wasLiked,
          likeCount: wasLiked ? comment.likeCount - 1 : comment.likeCount + 1
        }
      }
      return comment
    })
    this.setData({ comments })

    // 调用云函数（复用toggleLike，itemType=comment）
    unifiedService.callFunction(
      'unified-api', 'toggleLike',
      { itemId: commentId, itemType: 'comment' },
      'community'
    ).catch(error => {
      logger.error('评论点赞失败:', error)
    })
  },

  // 头像加载失败
  onAvatarError: function() {
    this.setData({ 'post.userAvatar': 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/temp/avatar1.png' })
  },

  // 评论头像加载失败
  onCommentAvatarError: function(e) {
    const index = e.currentTarget.dataset.index
    this.setData({ [`comments[${index}].userAvatar`]: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/temp/avatar2.png' })
  },

  // 聚焦评论输入
  focusCommentInput: function() {
    this.setData({ showEmoji: false })
    wx.createSelectorQuery().select('#commentInput').fields({ node: true }).exec((res) => {
      if (res[0] && res[0].node) res[0].node.focus()
    })
  },

  // 取消回复
  cancelReply: function() {
    this.setData({ replyingTo: '', replyingToId: '', commentText: '', canSend: false })
  },

  // 返回上一页
  goBack: function() {
    wx.navigateBack({ delta: 1 })
  },

  // 显示更多操作
  showMore: function() {
    const { post } = this.data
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
          case 0: this.sharePost(); break
          case 1: this.saveImages(); break
          case 2: this.copyLink(); break
          case 3: this.reportContent(); break
          case 4: this.toggleFollow(); break
        }
      }
    })
  },

  // 分享帖子
  sharePost: function() {
    wx.showShareMenu({
      withShareTicket: true
    })
  },

  // 保存图片
  saveImages: function() {
    const { post } = this.data
    if (!post.images || post.images.length === 0) {
      wx.showToast({ title: '暂无图片可保存', icon: 'none' })
      return
    }

    wx.showActionSheet({
      itemList: post.images.map((_, index) => `保存第${index + 1}张图片`),
      success: (res) => {
        const imageIndex = res.tapIndex
        wx.downloadFile({
          url: post.images[imageIndex],
          success: (res) => {
            wx.saveImageToPhotosAlbum({
              filePath: res.tempFilePath,
              success: () => {
                wx.showToast({ title: '保存成功', icon: 'success' })
              },
              fail: () => {
                wx.showToast({ title: '保存失败，请检查权限', icon: 'none' })
              }
            })
          },
          fail: () => {
            wx.showToast({ title: '下载失败', icon: 'none' })
          }
        })
      }
    })
  },

  // 复制链接
  copyLink: function() {
    const { postId } = this.data
    const link = `pages/post-detail/index?id=${postId}`

    wx.setClipboardData({
      data: link,
      success: () => {
        wx.showToast({ title: '链接已复制', icon: 'success' })
      }
    })
  },

  // 举报内容 - 调用举报云函数
  reportContent: function() {
    wx.showActionSheet({
      itemList: ['垃圾广告', '色情低俗', '政治敏感', '人身攻击', '侵权内容'],
      success: (res) => {
        const reasons = ['垃圾广告', '色情低俗', '政治敏感', '人身攻击', '侵权内容']
        const reason = reasons[res.tapIndex]

        wx.showModal({
          title: '举报确认',
          content: `确定要举报此内容为"${reason}"吗？`,
          success: (modalRes) => {
            if (modalRes.confirm) {
              unifiedService.reportContent(this.data.postId, 'post', reason)
                .then(result => {
                  if (result.success) {
                    wx.showToast({ title: '举报成功，感谢反馈', icon: 'success' })
                  }
                })
                .catch(error => {
                  logger.error('举报失败:', error)
                  wx.showToast({ title: '举报失败，请稍后重试', icon: 'none' })
                })
            }
          }
        })
      }
    })
  },

  // 切换评论排序
  changeSort: function(e) {
    const sortType = e.currentTarget.dataset.type
    if (sortType === this.data.sortType) return
    this.setData({ sortType, commentPage: 1, hasMoreComments: true, comments: [] })
    this.loadComments(true)
  },

  // 回复评论
  replyComment: function(e) {
    const commentId = e.currentTarget.dataset.id
    const username = e.currentTarget.dataset.name
    this.setData({
      replyingTo: username,
      replyingToId: commentId,
      commentText: `@${username} `,
      showEmoji: false
    })
  },

  // 评论输入
  onCommentInput: function(e) {
    this.setData({ commentText: e.detail.value, canSend: e.detail.value.trim().length > 0 })
  },

  // 发送评论 - 写入comments集合
  sendComment: function() {
    const commentText = this.data.commentText.trim()
    if (!commentText || this.data.isSubmitting) return

    this.setData({ isSubmitting: true })

    // 如果是回复模式，调用addReply；否则调用addComment
    const apiCall = this.data.replyingToId
      ? unifiedService.addReply(this.data.replyingToId, commentText)
      : unifiedService.addComment(this.data.postId, commentText)

    apiCall.then(result => {
      if (result.success) {
        // 构建新评论对象
        const newComment = {
          id: result.data.commentId || result.data.replyId || Date.now().toString(),
          userId: result.data.userId || '',
          userAvatar: result.data.avatar || result.data.userAvatar || 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/temp/avatar2.png',
          username: result.data.username || '我',
          timeAgo: '刚刚',
          content: commentText,
          isLiked: false,
          likeCount: 0,
          replies: []
        }

        this.setData({
          comments: [newComment, ...this.data.comments],
          commentText: '',
          canSend: false,
          replyingTo: '',
          replyingToId: '',
          showEmoji: false,
          'post.commentCount': this.data.post.commentCount + 1,
          isSubmitting: false
        })

        wx.showToast({ title: '评论成功', icon: 'success' })
        wx.vibrateShort({ type: 'light' })
      }
    }).catch(error => {
      logger.error('发送评论失败:', error)
      this.setData({ isSubmitting: false })
      wx.showToast({ title: '评论失败，请稍后重试', icon: 'none' })
    })
  },

  // 切换emoji选择器
  toggleEmoji: function() {
    this.setData({ showEmoji: !this.data.showEmoji })
  },

  // 选择emoji
  selectEmoji: function(e) {
    const emoji = e.currentTarget.dataset.emoji
    this.setData({
      commentText: this.data.commentText + emoji,
      showEmoji: false
    })
  },

  // 预览图片
  previewImage: function(e) {
    const urls = e.currentTarget.dataset.urls
    const current = e.currentTarget.dataset.current

    wx.previewImage({
      current: current,
      urls: urls,
      showmenu: true,
      enableLongPress: true,
      success: function() {
        wx.vibrateShort({ type: 'light' })
      }
    })
  },

  // 图片加载完成
  onImageLoad: function() {},

  // 加载更多评论
  loadMoreComments: function() {
    if (this.data.loadingComments || !this.data.hasMoreComments) return
    this.loadComments(false)
  },

  // 下拉刷新
  onPullDownRefresh: function() {
    this.loadPostDetail(this.data.postId)
    this.loadComments(true)
    wx.stopPullDownRefresh()
  },

  onShow: function() {},
  onHide: function() {},
  onUnload: function() {}
})
