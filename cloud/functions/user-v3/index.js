const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const { action, data } = event
  
  try {
    switch (action) {
      case 'getUserInfo':
        // 获取用户信息
        const userInfo = await db.collection('users').doc(data.userId).get()
        return { success: true, data: userInfo.data }
        
      case 'updateUserInfo':
        // 更新用户信息
        await db.collection('users').doc(data.userId).update({
          data: data.userInfo
        })
        return { success: true, message: '用户信息更新成功' }
        
      case 'createUser':
        // 创建新用户
        const result = await db.collection('users').add({
          data: {
            ...data.userInfo,
            createTime: db.serverDate(),
            updateTime: db.serverDate()
          }
        })
        return { success: true, data: { userId: result._id } }
        
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (error) {
    console.error('用户管理云函数错误:', error)
    return { success: false, error: error.message }
  }
}