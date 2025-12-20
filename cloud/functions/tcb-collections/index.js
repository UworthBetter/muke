/**
 * TCB藏品管理云函数
 * 适配腾讯云开发的云函数
 */

const cloud = require('wx-server-sdk')
cloud.init()

const db = cloud.database()

/**
 * 获取藏品列表（TCB版本）
 */
exports.main = async (event, context) => {
  const { action, data } = event
  const wxContext = cloud.getWXContext()
  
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
      case 'toggleFavorite':
        return await toggleFavorite(wxContext.OPENID, data)
      case 'getFavorites':
        return await getFavorites(wxContext.OPENID, data)
      case 'recordUserAction':
        return await recordUserAction(wxContext.OPENID, data)
      case 'getUserActions':
        return await getUserActions(wxContext.OPENID, data)
      case 'getCollectionsByType':
        return await getCollectionsByType(data)
      default:
        return {
          success: false,
          message: '未知的操作类型'
        }
    }
  } catch (error) {
    console.error('TCB云函数执行错误:', error)
    return {
      success: false,
      message: error.message
    }
  }
}

/**
 * 获取藏品列表
 */
async function getCollectionsList(params = {}) {
  const {
    page = 1,
    pageSize = 10,
    type = '',
    keyword = '',
    sortBy = 'createTime',
    sortOrder = 'desc'
  } = params
  
  // 构建查询条件
  let query = db.collection('collections').where({
    status: 'active'
  })
  
  // 类型筛选
  if (type && type !== 'all') {
    query = query.where({
      type: type
    })
  }
  
  // 关键词搜索
  if (keyword) {
    query = query.where({
      $or: [
        { title: db.RegExp({ regexp: keyword, options: 'i' }) },
        { creator: db.RegExp({ regexp: keyword, options: 'i' }) },
        { tags: db.RegExp({ regexp: keyword, options: 'i' }) }
      ]
    })
  }
  
  // 获取总数
  const countResult = await query.count()
  const total = countResult.total
  
  // 分页查询
  const result = await query
    .orderBy(sortBy, sortOrder === 'desc' ? 'desc' : 'asc')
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
 * 根据ID获取藏品详情
 */
async function getCollectionById(data) {
  const { id } = data
  
  if (!id) {
    return {
      success: false,
      message: '藏品ID不能为空'
    }
  }
  
  const result = await db.collection('collections')
    .where({ id: id, status: 'active' })
    .get()
  
  if (result.data.length === 0) {
    return {
      success: false,
      message: '藏品不存在'
    }
  }
  
  // 更新浏览量
  await updateViewCount(id)
  
  return {
    success: true,
    data: result.data[0]
  }
}

/**
 * 搜索藏品
 */
async function searchCollections(data) {
  const { keyword, page = 1, pageSize = 10 } = data
  
  if (!keyword) {
    return {
      success: false,
      message: '搜索关键词不能为空'
    }
  }
  
  const query = db.collection('collections').where({
    status: 'active',
    $or: [
      { title: db.RegExp({ regexp: keyword, options: 'i' }) },
      { creator: db.RegExp({ regexp: keyword, options: 'i' }) },
      { description: db.RegExp({ regexp: keyword, options: 'i' }) },
      { tags: db.RegExp({ regexp: keyword, options: 'i' }) }
    ]
  })
  
  const countResult = await query.count()
  const total = countResult.total
  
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
 * 获取热门藏品
 */
async function getHotCollections(data) {
  const { limit = 6 } = data
  
  // 按浏览量排序获取热门藏品
  const result = await db.collection('collections')
    .where({ status: 'active' })
    .orderBy('views', 'desc')
    .limit(limit)
    .get()
  
  return {
    success: true,
    data: result.data
  }
}

/**
 * 切换收藏状态
 */
async function toggleFavorite(openid, data) {
  const { collectionId } = data
  
  if (!collectionId) {
    return { success: false, message: '藏品ID不能为空' }
  }
  
  // 检查是否已收藏
  const existing = await db.collection('user_favorites')
    .where({
      _openid: openid,
      collectionId: collectionId
    })
    .get()
  
  if (existing.data.length > 0) {
    // 取消收藏
    await db.collection('user_favorites')
      .where({
        _openid: openid,
        collectionId: collectionId
      })
      .remove()
    
    // 更新藏品收藏数
    await db.collection('collections')
      .where({ id: collectionId })
      .update({
        data: {
          favoriteCount: db.command.inc(-1),
          updatedAt: db.serverDate()
        }
      })
    
    return {
      success: true,
      data: { isFavorite: false }
    }
  } else {
    // 添加收藏
    await db.collection('user_favorites').add({
      data: {
        collectionId: collectionId,
        createdAt: db.serverDate()
      }
    })
    
    // 更新藏品收藏数
    await db.collection('collections')
      .where({ id: collectionId })
      .update({
        data: {
          favoriteCount: db.command.inc(1),
          updatedAt: db.serverDate()
        }
      })
    
    return {
      success: true,
      data: { isFavorite: true }
    }
  }
}

/**
 * 获取用户收藏列表
 */
async function getFavorites(openid, data) {
  const { page = 1, pageSize = 10 } = data
  
  // 获取用户收藏的藏品ID列表
  const favorites = await db.collection('user_favorites')
    .where({ _openid: openid })
    .orderBy('createdAt', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get()
  
  if (favorites.data.length === 0) {
    return {
      success: true,
      data: { list: [], pagination: { page, pageSize, total: 0, totalPages: 0 } }
    }
  }
  
  // 获取藏品详情
  const collectionIds = favorites.data.map(fav => fav.collectionId)
  const collections = await db.collection('collections')
    .where({
      id: db.command.in(collectionIds),
      status: 'active'
    })
    .get()
  
  // 按收藏时间排序
  const sortedCollections = collectionIds.map(id => 
    collections.data.find(col => col.id === id)
  ).filter(col => col)
  
  return {
    success: true,
    data: {
      list: sortedCollections,
      pagination: {
        page,
        pageSize,
        total: favorites.data.length,
        totalPages: Math.ceil(favorites.data.length / pageSize)
      }
    }
  }
}

/**
 * 更新藏品浏览量
 */
async function updateViewCount(collectionId) {
  if (!collectionId) return
  
  try {
    await db.collection('collections')
      .where({ id: collectionId })
      .update({
        data: {
          views: db.command.inc(1),
          updatedAt: db.serverDate()
        }
      })
  } catch (error) {
    console.warn('更新浏览量失败:', error)
  }
}

/**
 * 记录用户行为
 */
async function recordUserAction(openid, data) {
  const { actionType, collectionId, timestamp } = data
  
  if (!actionType || !collectionId) {
    return { success: false, message: '缺少必要参数' }
  }
  
  try {
    // 记录用户行为
    await db.collection('user_actions').add({
      data: {
        _openid: openid,
        actionType: actionType,
        collectionId: collectionId,
        timestamp: timestamp || Date.now(),
        createdAt: db.serverDate()
      }
    })
    
    // 如果是浏览行为，同时更新藏品浏览量
    if (actionType === 'view') {
      await updateViewCount(collectionId)
    }
    
    return {
      success: true,
      message: '用户行为记录成功'
    }
  } catch (error) {
    console.error('记录用户行为失败:', error)
    return {
      success: false,
      message: error.message
    }
  }
}

/**
 * 获取用户行为记录
 */
async function getUserActions(openid, data) {
  const { actionType, limit = 20, offset = 0 } = data
  
  try {
    let query = db.collection('user_actions').where({
      _openid: openid
    })
    
    if (actionType) {
      query = query.where({
        actionType: actionType
      })
    }
    
    const result = await query
      .orderBy('timestamp', 'desc')
      .skip(offset)
      .limit(limit)
      .get()
    
    return {
      success: true,
      data: result.data
    }
  } catch (error) {
    console.error('获取用户行为记录失败:', error)
    return {
      success: false,
      message: error.message
    }
  }
}

/**
 * 按类型获取藏品
 */
async function getCollectionsByType(data) {
  const { types = [], limit = 10, page = 1 } = data
  
  if (!types || types.length === 0) {
    return {
      success: false,
      message: '类型参数不能为空'
    }
  }
  
  try {
    let query = db.collection('collections').where({
      status: 'active',
      type: db.command.in(types)
    })
    
    // 获取总数
    const countResult = await query.count()
    const total = countResult.total
    
    // 分页查询
    const result = await query
      .orderBy('views', 'desc')
      .skip((page - 1) * limit)
      .limit(limit)
      .get()
    
    return {
      success: true,
      data: {
        list: result.data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    }
  } catch (error) {
    console.error('按类型获取藏品失败:', error)
    return {
      success: false,
      message: error.message
    }
  }
}