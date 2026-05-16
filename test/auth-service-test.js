/**
 * 统一认证服务回归测试
 * 覆盖显式登录会话、自动身份获取和会话篡改清理。
 */

const assert = require('assert')

const AUTH_SERVICE_PATH = '../services/authService'

function createMockWx() {
  const storage = {}
  let loginCount = 0
  let currentUser = {
    _id: 'user_001',
    openId: 'openid_001',
    nickName: '测试用户',
    avatarUrl: '/assets/temp/avatar1.png',
    status: 'active',
    userLevel: '普通会员',
    points: 10,
    balance: 0,
    coupons: 0,
    nfts: 0
  }

  return {
    storage,
    setCurrentUser(user) {
      currentUser = { ...currentUser, ...user }
    },
    loginCount() {
      return loginCount
    },
    wx: {
      getStorageSync(key) {
        return storage[key] || null
      },
      setStorageSync(key, value) {
        storage[key] = value
      },
      removeStorageSync(key) {
        delete storage[key]
      },
      async login() {
        loginCount += 1
        return { code: `mock_code_${loginCount}` }
      },
      cloud: {
        async callFunction(options) {
          if (options.name !== 'user-auth') {
            return { result: { success: false, error: '未知云函数' } }
          }

          const action = options.data && options.data.action

          if (action === 'login') {
            currentUser = {
              ...currentUser,
              ...(options.data.userInfo || {})
            }

            return {
              result: {
                success: true,
                data: {
                  user: currentUser,
                  isNewUser: false
                }
              }
            }
          }

          if (action === 'getUserInfo') {
            return {
              result: {
                success: true,
                data: currentUser
              }
            }
          }

          if (action === 'logout') {
            return { result: { success: true, data: { message: '登出成功' } } }
          }

          if (action === 'getUserStats') {
            return {
              result: {
                success: true,
                data: { collectionCount: 1, followCount: 2, fansCount: 3 }
              }
            }
          }

          return { result: { success: false, error: '未知操作' } }
        }
      }
    }
  }
}

function loadAuthService(mock) {
  delete require.cache[require.resolve(AUTH_SERVICE_PATH)]
  global.wx = mock.wx
  return require(AUTH_SERVICE_PATH)
}

async function run() {
  const mock = createMockWx()
  const authService = loadAuthService(mock)

  assert.strictEqual(await authService.isLoggedIn(), false, '未显式登录时不应显示为已登录')

  const loginResult = await authService.login({
    nickName: '授权用户',
    avatarUrl: '/assets/temp/avatar1.png'
  })

  assert.strictEqual(loginResult.userInfo.nickName, '授权用户')
  assert.strictEqual(await authService.isLoggedIn(), true, '显式登录后应为已登录')
  assert.strictEqual(mock.storage.auth_session.openId, 'openid_001')
  assert.strictEqual(mock.storage.hasLoggedIn, true)

  mock.storage.userOpenid = 'tampered_openid'
  delete mock.storage.auth_session

  assert.strictEqual(await authService.isLoggedIn(), false, '旧会话 openId 被篡改后应失效')
  assert.strictEqual(mock.storage.hasLoggedIn, undefined)

  await authService.login()
  await authService.logout()

  assert.strictEqual(await authService.isLoggedIn(), false, '退出登录后应为未登录')
  assert.strictEqual(mock.storage.auth_session, undefined)
  assert.strictEqual(mock.storage.userOpenid, undefined)

  console.log('auth-service-test passed')
}

if (require.main === module) {
  run().catch((error) => {
    console.error(error)
    process.exit(1)
  })
}

module.exports = { run }
