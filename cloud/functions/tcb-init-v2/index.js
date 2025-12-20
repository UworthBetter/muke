const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const { action } = event
  
  try {
    switch (action) {
      case 'initDatabase':
        // 初始化数据库集合
        const collections = ['users', 'models', 'artworks', 'collections']
        
        for (const collectionName of collections) {
          try {
            // 检查集合是否存在，如果不存在则创建
            const collectionInfo = await db.collection(collectionName).get()
            console.log(`集合 ${collectionName} 已存在`)
          } catch (error) {
            // 集合不存在，创建示例数据
            if (collectionName === 'users') {
              await db.collection(collectionName).add({
                data: {
                  name: '管理员',
                  role: 'admin',
                  createTime: db.serverDate()
                }
              })
            }
            console.log(`集合 ${collectionName} 初始化完成`)
          }
        }
        
        return { success: true, message: '数据库初始化完成' }
        
      case 'checkStatus':
        // 检查数据库状态
        const status = {
          users: false,
          models: false,
          artworks: false,
          collections: false
        }
        
        for (const collectionName of Object.keys(status)) {
          try {
            await db.collection(collectionName).limit(1).get()
            status[collectionName] = true
          } catch (error) {
            status[collectionName] = false
          }
        }
        
        return { success: true, data: status }
        
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (error) {
    console.error('初始化云函数错误:', error)
    return { success: false, error: error.message }
  }
}