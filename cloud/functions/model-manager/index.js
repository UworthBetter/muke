/**
 * 模型管理云函数 - 简化版本
 * 移除外部依赖，直接在云函数中实现功能
 */

const cloud = require('wx-server-sdk')
cloud.init()

const db = cloud.database()

/**
 * 模型管理云函数主入口
 */
exports.main = async (event, context) => {
  const { action, data } = event
  
  try {
    switch (action) {
      case 'scanModels':
        return await scanModels()
      case 'getModelList':
        return await getModelList(data)
      case 'getModelById':
        return await getModelById(data)
      case 'updateModel':
        return await updateModel(data)
      case 'deleteModel':
        return await deleteModel(data)
      default:
        return {
          success: false,
          message: '未知的操作类型'
        }
    }
  } catch (error) {
    console.error('模型管理云函数错误:', error)
    return {
      success: false,
      message: error.message
    }
  }
}

/**
 * 扫描模型文件（简化版本）
 */
async function scanModels() {
  try {
    // 这里简化处理，直接返回成功
    // 实际项目中应该扫描assets/models目录并更新数据库
    return {
      success: true,
      message: '模型扫描功能已简化，请在本地环境中使用完整功能',
      data: []
    }
  } catch (error) {
    console.error('扫描模型错误:', error)
    return {
      success: false,
      message: error.message
    }
  }
}

/**
 * 获取模型列表
 */
async function getModelList(params = {}) {
  const {
    page = 1,
    pageSize = 10,
    type = '',
    keyword = ''
  } = params
  
  let query = db.collection('models').where({
    status: 'active'
  })
  
  // 类型筛选
  if (type && type !== 'all') {
    query = query.where({
      fileType: type
    })
  }
  
  // 关键词搜索
  if (keyword) {
    query = query.where({
      $or: [
        { name: db.RegExp({ regexp: keyword, options: 'i' }) },
        { description: db.RegExp({ regexp: keyword, options: 'i' }) },
        { tags: db.RegExp({ regexp: keyword, options: 'i' }) }
      ]
    })
  }
  
  // 获取总数
  const countResult = await query.count()
  const total = countResult.total
  
  // 分页查询
  const result = await query
    .orderBy('createTime', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get()
  
  return {
    success: true,
    data: {
      list: result.data,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    }
  }
}

/**
 * 根据ID获取模型详情
 */
async function getModelById(data) {
  const { id } = data
  
  if (!id) {
    return {
      success: false,
      message: '模型ID不能为空'
    }
  }
  
  const result = await db.collection('models')
    .where({ _id: id, status: 'active' })
    .get()
  
  if (result.data.length === 0) {
    return {
      success: false,
      message: '模型不存在'
    }
  }
  
  return {
    success: true,
    data: result.data[0]
  }
}

/**
 * 更新模型信息
 */
async function updateModel(data) {
  const { id, updateData } = data
  
  if (!id || !updateData) {
    return {
      success: false,
      message: '模型ID和更新数据不能为空'
    }
  }
  
  await db.collection('models')
    .where({ _id: id })
    .update({
      data: {
        ...updateData,
        updateTime: db.serverDate()
      }
    })
  
  return {
    success: true,
    message: '模型更新成功'
  }
}

/**
 * 删除模型
 */
async function deleteModel(data) {
  const { id } = data
  
  if (!id) {
    return {
      success: false,
      message: '模型ID不能为空'
    }
  }
  
  // 软删除：更新状态为deleted
  await db.collection('models')
    .where({ _id: id })
    .update({
      data: {
        status: 'deleted',
        deleteTime: db.serverDate()
      }
    })
  
  return {
    success: true,
    message: '模型删除成功'
  }
}