// 登录按钮组件逻辑
const loginService = require('../../utils/loginService')

Component({
  properties: {
    // 组件外部传入的属性
  },

  data: {
    isLoggedIn: false,
    userInfo: null,
    isLoading: false
  },

  lifetimes: {
    attached() {
      // 组件挂载时检查登录状态
      this.checkLoginStatus()
    }
  },

  methods: {
    // 检查登录状态
    async checkLoginStatus() {
      this.setData({ isLoading: true })
      
      try {
        const isLoggedIn = await loginService.checkLoginStatus()
        if (isLoggedIn) {
          const userInfo = await loginService.getCurrentUser()
          this.setData({
            isLoggedIn: true,
            userInfo: userInfo,
            isLoading: false
          })
        } else {
          this.setData({ 
            isLoggedIn: false, 
            userInfo: null,
            isLoading: false 
          })
        }
      } catch (error) {
        console.error('检查登录状态失败:', error)
        this.setData({ 
          isLoggedIn: false, 
          userInfo: null,
          isLoading: false 
        })
      }
    },

    // 处理登录 - 使用微信官方授权登录
    async handleLogin() {
      try {
        wx.showLoading({
          title: '登录中...',
          mask: true
        })

        // 第一步：获取登录code
        const loginResult = await wx.login()
        
        if (!loginResult.code) {
          throw new Error('获取登录code失败')
        }

        // 第二步：调用云函数进行微信授权登录
        const result = await loginService.wechatLogin(loginResult.code)
        
        this.setData({
          isLoggedIn: true,
          userInfo: result.data.userInfo
        })

        wx.hideLoading()
        
        // 登录成功提示
        wx.showToast({
          title: result.data.isNewUser ? '欢迎新用户！' : '登录成功',
          icon: 'success',
          duration: 2000
        })

        // 触发登录成功事件
        this.triggerEvent('loginSuccess', {
          userInfo: result.data.userInfo,
          isNewUser: result.data.isNewUser
        })

      } catch (error) {
        wx.hideLoading()
        
        console.error('登录失败:', error)
        
        wx.showToast({
          title: '登录失败，请重试',
          icon: 'error',
          duration: 2000
        })
      }
    },

    // 使用默认用户信息登录
    async handleLoginWithDefaultInfo() {
      try {
        wx.showLoading({
          title: '登录中...',
          mask: true
        })

        // 获取登录code
        const loginResult = await wx.login()
        
        // 使用默认用户信息
        const defaultUserInfo = {
          nickName: '微信用户',
          avatarUrl: '/assets/avatars/default-avatar.jpg',
          gender: 0,
          province: '',
          city: '',
          country: ''
        }
        
        // 调用云函数进行登录验证
        const result = await loginService.wechatLogin(loginResult.code)
        
        this.setData({
          isLoggedIn: true,
          userInfo: result.data.userInfo
        })

        wx.hideLoading()
        
        // 登录成功提示
        wx.showToast({
          title: result.data.isNewUser ? '欢迎新用户！' : '登录成功',
          icon: 'success',
          duration: 2000
        })

        // 触发登录成功事件
        this.triggerEvent('loginSuccess', {
          userInfo: result.data.userInfo,
          isNewUser: result.data.isNewUser
        })

      } catch (error) {
        wx.hideLoading()
        
        console.error('使用默认信息登录失败:', error)
        
        wx.showToast({
          title: '登录失败，请重试',
          icon: 'error',
          duration: 2000
        })
      }
    },

    // 处理退出登录
    handleLogout() {
      wx.showModal({
        title: '确认退出',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            loginService.logout()
            
            this.setData({
              isLoggedIn: false,
              userInfo: null
            })

            // 触发退出登录事件
            this.triggerEvent('logoutSuccess')
            
            wx.showToast({
              title: '已退出登录',
              icon: 'success',
              duration: 1500
            })
          }
        }
      })
    }
  }
})