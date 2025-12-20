const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 微信开放平台配置（需要在小程序后台配置）
const WECHAT_CONFIG = {
  appid: process.env.WECHAT_APPID || '你的小程序AppID',
  secret: process.env.WECHAT_SECRET || '你的小程序AppSecret'
}

exports.main = async (event, context) => {
  const { action, data } = event
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  
  try {
    switch (action) {
      case 'wechatAuthLogin':
        // 微信官方授权登录 - 开发期使用云开发自带的openid验证
        console.log('微信官方授权登录请求，code:', data.code)
        
        if (!data.code) {
          return { 
            success: false, 
            error: '缺少登录code' 
          }
        }
        
        // 开发期：直接使用云开发环境提供的openid
        // 正式环境：使用微信官方授权获取openid
        const userOpenid = openid
        
        console.log('开发期使用云开发openid:', userOpenid)
        
        // 验证openid是否有效
        if (!userOpenid || userOpenid.length < 20) {
          return { 
            success: false, 
            error: '无效的用户身份标识' 
          }
        }
        
        // 根据openid查找用户，确保查询条件严格匹配
        const userQuery = await db.collection('users').where({
          openid: userOpenid
        }).get()
        
        console.log('用户查询结果:', userQuery.data.length, '条记录')
        
        if (userQuery.data.length > 0) {
          // 用户已存在，严格验证openid匹配
          const existingUser = userQuery.data[0]
          
          // 双重验证：确保查询到的用户openid与当前openid一致
          if (existingUser.openid !== userOpenid) {
            console.error('openid不匹配:', existingUser.openid, 'vs', userOpenid)
            return { 
              success: false, 
              error: '用户身份验证失败' 
            }
          }
          
          // 更新最后登录时间
          await db.collection('users').doc(existingUser._id).update({
            data: {
              lastLoginTime: db.serverDate(),
              updateTime: db.serverDate(),
              loginCount: (existingUser.loginCount || 0) + 1
            }
          })
          
          // 获取更新后的用户信息
          const updatedUser = await db.collection('users').doc(existingUser._id).get()
          
          console.log('用户登录成功（现有用户）:', existingUser._id)
          
          return { 
            success: true, 
            data: { 
              userInfo: updatedUser.data,
              isNewUser: false 
            } 
          }
        } else {
          // 新用户，创建用户记录
          const newUser = {
            openid: userOpenid,
            // 基础用户信息（使用默认信息）
            nickName: '微信用户',
            avatarUrl: '/assets/avatars/default-avatar.jpg',
            gender: 0,
            province: '',
            city: '',
            country: '',
            // 用户等级和会员信息
            userLevel: 'VIP会员',
            membershipType: 'standard',
            membershipExpiry: null,
            // 资产信息
            balance: 8888.00,
            points: 5280,
            coupons: 3,
            nfts: 28,
            // 统计数据
            collectionCount: 0,
            followCount: 0,
            fansCount: 0,
            // 系统信息
            createTime: db.serverDate(),
            updateTime: db.serverDate(),
            lastLoginTime: db.serverDate(),
            status: 'active',
            loginCount: 1
          }
          
          const result = await db.collection('users').add({
            data: newUser
          })
          
          console.log('新用户创建成功:', result._id)
          
          return { 
            success: true, 
            data: { 
              userInfo: { ...newUser, _id: result._id },
              isNewUser: true 
            } 
          }
        }
        
      case 'getUserInfo':
        // 获取当前用户信息，如果不存在则自动创建
        const currentUser = await db.collection('users').where({
          openid: openid
        }).get()
        
        if (currentUser.data.length > 0) {
          return { success: true, data: currentUser.data[0] }
        } else {
          // 用户不存在，自动创建新用户记录
          console.log('用户不存在，自动创建新用户，openid:', openid)
          
          const newUser = {
            openid: openid,
            // 基础用户信息（使用默认信息）
            nickName: '微信用户',
            avatarUrl: '/assets/avatars/default-avatar.jpg',
            gender: 0,
            province: '',
            city: '',
            country: '',
            // 用户等级和会员信息
            userLevel: 'VIP会员',
            membershipType: 'standard',
            membershipExpiry: null,
            // 资产信息
            balance: 8888.00,
            points: 5280,
            coupons: 3,
            nfts: 28,
            // 统计数据
            collectionCount: 0,
            followCount: 0,
            fansCount: 0,
            // 系统信息
            createTime: db.serverDate(),
            updateTime: db.serverDate(),
            lastLoginTime: db.serverDate(),
            status: 'active',
            loginCount: 1
          }
          
          const result = await db.collection('users').add({
            data: newUser
          })
          
          console.log('自动创建用户成功:', result._id)
          
          return { 
            success: true, 
            data: { ...newUser, _id: result._id }
          }
        }
        
      case 'updateUserInfo':
        // 更新用户信息
        const userToUpdate = await db.collection('users').where({
          openid: openid
        }).get()
        
        if (userToUpdate.data.length > 0) {
          await db.collection('users').doc(userToUpdate.data[0]._id).update({
            data: {
              ...data,
              updateTime: db.serverDate()
            }
          })
          return { success: true, message: '用户信息更新成功' }
        } else {
          return { success: false, error: '用户不存在' }
        }
        
      case 'updateUserAssets':
        // 更新用户资产信息
        const userForAssets = await db.collection('users').where({
          openid: openid
        }).get()
        
        if (userForAssets.data.length > 0) {
          await db.collection('users').doc(userForAssets.data[0]._id).update({
            data: {
              ...data,
              updateTime: db.serverDate()
            }
          })
          return { success: true, message: '用户资产更新成功' }
        } else {
          return { success: false, error: '用户不存在' }
        }
        
      case 'updateUserStats':
        // 更新用户统计数据
        const userForStats = await db.collection('users').where({
          openid: openid
        }).get()
        
        if (userForStats.data.length > 0) {
          await db.collection('users').doc(userForStats.data[0]._id).update({
            data: {
              ...data,
              updateTime: db.serverDate()
            }
          })
          return { success: true, message: '用户统计数据更新成功' }
        } else {
          return { success: false, error: '用户不存在' }
        }
        
      case 'getUserStats':
        // 获取用户统计数据
        const userStats = await db.collection('users').where({
          openid: openid
        }).get()
        
        if (userStats.data.length > 0) {
          const userId = userStats.data[0]._id
          
          // 获取用户收藏数量
          const collectionCount = await db.collection('user_favorites').where({
            userId: userId
          }).count()
          
          // 获取用户关注数量
          const followCount = await db.collection('user_actions').where({
            userId: userId,
            actionType: 'follow'
          }).count()
          
          // 获取粉丝数量
          const fansCount = await db.collection('user_actions').where({
            targetUserId: userId,
            actionType: 'follow'
          }).count()
          
          return {
            success: true,
            data: {
              collectionCount: collectionCount.total || 0,
              followCount: followCount.total || 0,
              fansCount: fansCount.total || 0
            }
          }
        } else {
          return { success: false, error: '用户不存在' }
        }
        
      case 'fixMissingFields':
        // 修复现有用户缺失的字段
        const usersToFix = await db.collection('users').where({
          $or: [
            { balance: { $exists: false } },
            { points: { $exists: false } },
            { coupons: { $exists: false } },
            { nfts: { $exists: false } },
            { userLevel: { $exists: false } }
          ]
        }).get()
        
        console.log('需要修复的用户数量:', usersToFix.data.length)
        
        let fixedCount = 0
        for (const user of usersToFix.data) {
          const updateData = {}
          
          // 添加缺失的资产字段
          if (user.balance === undefined) updateData.balance = 8888.00
          if (user.points === undefined) updateData.points = 5280
          if (user.coupons === undefined) updateData.coupons = 3
          if (user.nfts === undefined) updateData.nfts = 28
          if (user.userLevel === undefined) updateData.userLevel = 'VIP会员'
          if (user.collectionCount === undefined) updateData.collectionCount = 0
          if (user.followCount === undefined) updateData.followCount = 0
          if (user.fansCount === undefined) updateData.fansCount = 0
          
          // 添加更新时间
          updateData.updateTime = db.serverDate()
          
          if (Object.keys(updateData).length > 0) {
            await db.collection('users').doc(user._id).update({
              data: updateData
            })
            fixedCount++
          }
        }
        
        return {
          success: true,
          message: `成功修复 ${fixedCount} 个用户的缺失字段`,
          fixedCount: fixedCount
        }
        
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (error) {
    console.error('用户管理云函数错误:', error)
    return { success: false, error: error.message }
  }
}