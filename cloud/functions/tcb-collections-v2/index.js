const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const { action, collection, data, query } = event
  
  try {
    switch (action) {
      case 'get':
        // 查询数据
        const result = await db.collection(collection).where(query).get()
        return { success: true, data: result.data }
        
      case 'add':
        // 添加数据
        const addResult = await db.collection(collection).add({
          data: {
            ...data,
            createTime: db.serverDate(),
            updateTime: db.serverDate()
          }
        })
        return { success: true, data: { id: addResult._id } }
        
      case 'update':
        // 更新数据
        await db.collection(collection).doc(data._id).update({
          data: {
            ...data,
            updateTime: db.serverDate()
          }
        })
        return { success: true, message: '更新成功' }
        
      case 'delete':
        // 删除数据
        await db.collection(collection).doc(data._id).remove()
        return { success: true, message: '删除成功' }
        
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (error) {
    console.error('集合管理云函数错误:', error)
    return { success: false, error: error.message }
  }
}