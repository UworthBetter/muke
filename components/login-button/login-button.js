// 登录按钮组件逻辑
const authService = require('../../services/authService')

Component({
  properties: {},

  data: {
    isLoggedIn: false,
    userInfo: null,
    isLoading: false
  },

  lifetimes: {
    attached() {
      this.checkLoginStatus()
    }
  },

  methods: {
    // 检查登录状态
    async checkLoginStatus() {
      this.setData({ isLoading: true })

      try {
        const isLoggedIn = await authService.isLoggedIn()
        if (isLoggedIn) {
          const userInfo = await authService.getCurrentUser()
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

    // 点击登录按钮，通知页面显示授权弹窗
    handleLogin() {
      this.triggerEvent('authStart')
    },

    // 页面调用：确认授权登录
    async confirmLogin(userInfo) {
      try {
        const result = await authService.login(userInfo)

        this.setData({
          isLoggedIn: true,
          userInfo: result.userInfo
        })

        this.triggerEvent('loginSuccess', {
          userInfo: result.userInfo,
          isNewUser: result.isNewUser
        })

        return result
      } catch (error) {
        console.error('登录失败:', error)
        throw error
      }
    },

    // 退出登录
    handleLogout() {
      wx.showModal({
        title: '确认退出',
        content: '确定要退出登录吗？',
        success: async (res) => {
          if (res.confirm) {
            await authService.logout()

            this.setData({
              isLoggedIn: false,
              userInfo: null
            })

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
