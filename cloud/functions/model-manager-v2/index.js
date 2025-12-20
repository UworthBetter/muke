const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const { action, modelName, data, query } = event
  
  try {
    switch (action) {
      case 'getModelList':
        // 获取模型列表
        const result = await db.collection('models').where(query).get()
        return { success: true, data: result.data }
        
      case 'createModel':
        // 创建模型
        const createResult = await db.collection('models').add({
          data: {
            ...data,
            createTime: db.serverDate(),
            updateTime: db.serverDate()
          }
        })
        return { success: true, data: { modelId: createResult._id } }
        
      case 'updateModel':
        // 更新模型
        await db.collection('models').doc(data._id).update({
          data: {
            ...data,
            updateTime: db.serverDate()
          }
        })
        return { success: true, message: '模型更新成功' }
        
      case 'deleteModel':
        // 删除模型
        await db.collection('models').doc(data._id).remove()
        return { success: true, message: '模型删除成功' }
        
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (error) {
    console.error('模型管理云函数错误:', error)
    return { success: false, error: error.message }
  }
}