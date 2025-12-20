const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

/**
 * 藏品管理云函数
 * 支持获取藏品列表、详情、搜索等功能
 */
exports.main = async (event, context) => {
  console.log('收到请求:', JSON.stringify(event))
  
  // 解析参数，兼容不同的参数格式
  let action, data
  if (event.action) {
    action = event.action
    data = event.data
  } else if (event.data && event.data.action) {
    action = event.data.action
    data = event.data.data
  } else {
    // 直接解析所有可能的参数
    action = event.action || event
    data = event.data || event
  }
  
  console.log('解析后的参数:', { action, data })
  
  try {
    switch (action) {
      case 'getList':
        return await getCollectionsList(data)
        
      case 'getById':
        return await getCollectionById(data)
        
      case 'search':
        return await searchCollections(data)
        
      case 'getHot':
        return await getHotCollections(data)
        
      default:
        return {
          success: false,
          error: '未知操作',
          data: null
        }
    }
  } catch (error) {
    console.error('藏品管理云函数错误:', error)
    return {
      success: false,
      error: error.message,
      data: null
    }
  }
}

/**
 * 获取藏品列表（分页）
 */
async function getCollectionsList(params = {}) {
  const {
    page = 1,
    pageSize = 10,
    type,
    keyword,
    sortBy = 'createTime',
    sortOrder = 'desc'
  } = params

  try {
    // 构建查询条件
    const query = {}
    
    // 类型过滤
    if (type && type !== 'all') {
      query.type = type
    }
    
    // 关键词搜索
    if (keyword && keyword.trim()) {
      query.name = _.db.RegExp({
        regexp: keyword,
        options: 'i'
      })
    }
    
    // 基础查询
    let collectionQuery = db.collection('collections').where(query)
    
    // 排序
    collectionQuery = collectionQuery.orderBy(sortBy, sortOrder)
    
    // 计算跳过数量
    const skip = (page - 1) * pageSize
    
    // 执行查询
    const countResult = await collectionQuery.count()
    const dataResult = await collectionQuery.skip(skip).limit(pageSize).get()
    
    // 转换数据格式
    const list = dataResult.data.map(item => {
      // 处理时间戳
      if (item.createTime && item.createTime.$date) {
        item.createTime = new Date(item.createTime.$date).toISOString()
      }
      if (item.updateTime && item.updateTime.$date) {
        item.updateTime = new Date(item.updateTime.$date).toISOString()
      }
      
      return item
    })
    
    return {
      success: true,
      data: {
        list,
        pagination: {
          current: page,
          pageSize,
          total: countResult.total,
          hasNext: skip + pageSize < countResult.total
        }
      }
    }
  } catch (error) {
    console.error('获取藏品列表失败:', error)
    throw error
  }
}

/**
 * 根据ID获取藏品详情
 */
async function getCollectionById(params = {}) {
  const { id } = params
  
  if (!id) {
    throw new Error('藏品ID不能为空')
  }
  
  try {
    const result = await db.collection('collections').doc(id).get()
    
    if (!result.data) {
      return {
        success: true,
        data: null
      }
    }
    
    const item = result.data
    
    // 处理时间戳
    if (item.createTime && item.createTime.$date) {
      item.createTime = new Date(item.createTime.$date).toISOString()
    }
    if (item.updateTime && item.updateTime.$date) {
      item.updateTime = new Date(item.updateTime.$date).toISOString()
    }
    
    return {
      success: true,
      data: item
    }
  } catch (error) {
    console.error('获取藏品详情失败:', error)
    throw error
  }
}

/**
 * 搜索藏品
 */
async function searchCollections(params = {}) {
  const { keyword, page = 1, pageSize = 10 } = params
  
  if (!keyword || !keyword.trim()) {
    return getCollectionsList({ page, pageSize })
  }
  
  try {
    // 构建搜索条件（搜索标题、描述、标签）
    const searchQuery = _.or([
      {
        name: _.db.RegExp({
          regexp: keyword,
          options: 'i'
        })
      },
      {
        description: _.db.RegExp({
          regexp: keyword,
          options: 'i'
        })
      },
      {
        tags: _.db.RegExp({
          regexp: keyword,
          options: 'i'
        })
      },
      {
        creator: _.db.RegExp({
          regexp: keyword,
          options: 'i'
        })
      }
    ])
    
    const skip = (page - 1) * pageSize
    
    // 执行搜索
    const countResult = await db.collection('collections').where(searchQuery).count()
    const dataResult = await db.collection('collections')
      .where(searchQuery)
      .orderBy('createTime', 'desc')
      .skip(skip)
      .limit(pageSize)
      .get()
    
    // 转换数据格式
    const list = dataResult.data.map(item => {
      if (item.createTime && item.createTime.$date) {
        item.createTime = new Date(item.createTime.$date).toISOString()
      }
      if (item.updateTime && item.updateTime.$date) {
        item.updateTime = new Date(item.updateTime.$date).toISOString()
      }
      return item
    })
    
    return {
      success: true,
      data: {
        list,
        pagination: {
          current: page,
          pageSize,
          total: countResult.total,
          hasNext: skip + pageSize < countResult.total
        }
      }
    }
  } catch (error) {
    console.error('搜索藏品失败:', error)
    throw error
  }
}

/**
 * 获取热门藏品
 */
async function getHotCollections(params = {}) {
  const { limit = 6 } = params
  
  try {
    // 根据浏览量和点赞数排序获取热门藏品
    const result = await db.collection('collections')
      .orderBy('views', 'desc')
      .orderBy('likes', 'desc')
      .limit(limit)
      .get()
    
    // 转换数据格式
    const list = result.data.map(item => {
      if (item.createTime && item.createTime.$date) {
        item.createTime = new Date(item.createTime.$date).toISOString()
      }
      if (item.updateTime && item.updateTime.$date) {
        item.updateTime = new Date(item.updateTime.$date).toISOString()
      }
      return item
    })
    
    return {
      success: true,
      data: {
        list,
        pagination: {
          current: 1,
          pageSize: limit,
          total: list.length,
          hasNext: false
        }
      }
    }
  } catch (error) {
    console.error('获取热门藏品失败:', error)
    throw error
  }
}