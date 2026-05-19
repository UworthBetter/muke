/**
 * 用户服务
 * 统一处理用户认证、登录、信息获取等功能
 */

const userAuthManager = require('../utils/userAuth')
const logger = require('../utils/logger').createServiceLogger('UserService')

class UserService {
  constructor() {
    this.currentUser = null
    this.isInitialized = false
  }

  /**
   * 初始化用户服务
   */
  async initialize() {
    if (this.isInitialized) {
      return this.currentUser
    }

    try {
      logger.debug('正在初始化用户服务...')
      
      // 获取当前用户
      this.currentUser = await userAuthManager.getCurrentUser()
      
      // 记录用户行为
      await this._recordUserAction('app_init')
      
      this.isInitialized = true
      logger.info('用户服务初始化成功', {
        userId: this.currentUser._id,
        status: this.currentUser.status
      })
      
      return this.currentUser
      
    } catch (error) {
      logger.error('用户服务初始化失败:', error)
      throw error
    }
  }

  /**
   * 获取当前用户信息
   */
  async getCurrentUser() {
    if (!this.isInitialized) {
      await this.initialize()
    }
    return this.currentUser
  }

  /**
   * 获取用户ID（用于评论系统）
   */
  async getUserId() {
    const user = await this.getCurrentUser()
    return user._id
  }

  /**
   * 获取用户昵称
   */
  async getUserNickname() {
    const user = await this.getCurrentUser()
    return user.nickName || '微信用户'
  }

  /**
   * 获取用户头像
   */
  async getUserAvatar() {
    const user = await this.getCurrentUser()
    return user.avatarUrl || '/assets/avatars/default-avatar.jpg'
  }

  /**
   * 检查是否为匿名用户
   */
  async isAnonymous() {
    const user = await this.getCurrentUser()
    return user.isAnonymous || user.status === 'anonymous'
  }

  /**
   * 更新用户资料
   */
  async updateProfile(userInfo) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'user-auth',
        data: {
          action: 'updateProfile',
          userInfo: userInfo
        }
      })

      if (result.result && result.result.success) {
        // 刷新本地用户信息
        await this.refreshUserInfo()
        
        logger.info('用户资料更新成功')
        return result.result
      } else {
        throw new Error(result.result.error || '更新用户资料失败')
      }
      
    } catch (error) {
      logger.error('更新用户资料失败:', error)
      throw error
    }
  }

  /**
   * 刷新用户信息
   */
  async refreshUserInfo() {
    try {
      // 清除认证管理器缓存
      userAuthManager.clearUserCache()
      
      // 重新获取用户信息
      this.currentUser = await userAuthManager.getCurrentUser()
      
      logger.info('用户信息刷新成功')
      return this.currentUser
      
    } catch (error) {
      logger.error('刷新用户信息失败:', error)
      throw error
    }
  }

  /**
   * 用户登出
   */
  async logout() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'user-auth',
        data: {
          action: 'logout'
        }
      })

      // 清除本地缓存
      userAuthManager.clearUserCache()
      this.currentUser = null
      this.isInitialized = false
      
      logger.info('用户登出成功')
      return result.result
      
    } catch (error) {
      logger.error('用户登出失败:', error)
      throw error
    }
  }

  /**
   * 提交评论
   */
  async submitComment(modelId, content) {
    try {
      // 确保用户已登录
      await this.getCurrentUser()
      
      const result = await wx.cloud.callFunction({
        name: 'unified-api',
        data: {
          action: 'addComment',
          service: 'community',
          data: {
            modelId: modelId,
            content: content
          }
        }
      })

      if (result.result && result.result.success) {
        // 记录评论行为
        await this._recordUserAction('submit_comment', {
          modelId: modelId,
          commentId: result.result.data.commentId,
          contentLength: content.length
        })
        
        logger.info('评论提交成功', {
          modelId: modelId,
          commentId: result.result.data.commentId
        })
        
        return result.result
      } else {
        throw new Error(result.result.error || '提交评论失败')
      }
      
    } catch (error) {
      logger.error('提交评论失败:', error)
      throw error
    }
  }

  /**
   * 获取评论列表
   */
  async getComments(modelId, page = 1, pageSize = 10, sort = 'latest') {
    try {
      const result = await wx.cloud.callFunction({
        name: 'unified-api',
        data: {
          action: 'getComments',
          service: 'community',
          data: {
            modelId: modelId,
            page: page,
            pageSize: pageSize,
            sort: sort
          }
        }
      })

      if (result.result && result.result.success) {
        logger.debug('获取评论列表成功', {
          modelId: modelId,
          count: result.result.data.comments.length,
          total: result.result.data.total
        })
        
        return result.result.data
      } else {
        throw new Error(result.result.error || '获取评论失败')
      }
      
    } catch (error) {
      logger.error('获取评论列表失败:', error)
      throw error
    }
  }

  /**
   * 点赞/取消点赞
   */
  async toggleLike(commentId) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'unified-api',
        data: {
          action: 'toggleLike',
          service: 'community',
          data: {
            itemId: commentId,
            itemType: 'comment'
          }
        }
      })

      if (result.result && result.result.success) {
        // 记录点赞行为
        await this._recordUserAction('toggle_like', {
          commentId: commentId,
          isLiked: result.result.data.isLiked
        })
        
        return result.result
      } else {
        throw new Error(result.result.error || '点赞操作失败')
      }
      
    } catch (error) {
      logger.error('点赞操作失败:', error)
      throw error
    }
  }

  /**
   * 记录用户行为
   * @private
   */
  async _recordUserAction(actionType, extraData = {}) {
    try {
      await wx.cloud.callFunction({
        name: 'user-auth',
        data: {
          action: 'recordAction',
          actionType: actionType,
          extraData: extraData
        }
      })
      
    } catch (error) {
      logger.warn('记录用户行为失败:', error)
      // 不抛出错误，避免影响主要功能
    }
  }

  /**
   * 获取用户统计信息
   */
  async getUserStats() {
    try {
      const user = await this.getCurrentUser()
      
      // 模拟统计数据，实际应该从数据库获取
      return {
        collectionCount: user.collectionCount || 0,
        followCount: user.followCount || 0,
        fansCount: user.fansCount || 0,
        commentCount: 0, // 暂未实现
        likeCount: 0     // 暂未实现
      }
      
    } catch (error) {
      logger.error('获取用户统计信息失败:', error)
      return {
        collectionCount: 0,
        followCount: 0,
        fansCount: 0,
        commentCount: 0,
        likeCount: 0
      }
    }
  }

  /**
   * 检查用户权限
   */
  async checkPermission(permission) {
    const user = await this.getCurrentUser()
    
    switch (permission) {
      case 'comment':
        return true // 所有用户都可以评论
      case 'like':
        return true // 所有用户都可以点赞
      case 'edit_profile':
        return !user.isAnonymous && user.status !== 'anonymous'
      case 'view_sensitive':
        return user.status === 'active' && user.userLevel !== '访客'
      default:
        return false
    }
  }
}

// 创建单例实例
const userService = new UserService()

module.exports = userService