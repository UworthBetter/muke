const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

/**
 * 统一API云函数
 * 整合多个功能，减少云函数数量，提高性能
 */
exports.main = async (event, context) => {
  console.log('收到请求:', JSON.stringify(event))
  
  // 解析参数，兼容不同的参数格式
  let action, data, service
  if (event.action) {
    action = event.action
    data = event.data || {}
    service = event.service || 'collections'
  } else if (event.data) {
    action = event.data.action
    data = event.data.data || {}
    service = event.data.service || 'collections'
  }
  
  console.log('解析后的参数:', { service, action, data })
  
  try {
    // 根据服务类型调用不同的处理函数
    switch (service) {
      case 'collections':
        return await handleCollections(action, data)
      case 'users':
        return await handleUsers(action, data)
      case 'community':
        return await handleCommunity(action, data)
      default:
        return {
          success: false,
          error: '未知服务',
          data: null
        }
    }
  } catch (error) {
    console.error('统一API云函数错误:', error)
    return {
      success: false,
      error: error.message,
      data: null
    }
  }
}

/**
 * 处理藏品相关请求
 */
async function handleCollections(action, data) {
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
        error: '藏品服务未知操作',
        data: null
      }
  }
}

/**
 * 处理用户相关请求
 */
async function handleUsers(action, data) {
  switch (action) {
    case 'toggleFavorite':
      return await toggleFavorite(data)
      
    case 'getFavorites':
      return await getUserFavorites(data)
      
    case 'recordView':
      return await recordView(data)
      
    case 'getUserStats':
      return await getUserStats(data)
      
    default:
      return {
        success: false,
        error: '用户服务未知操作',
        data: null
      }
  }
}

/**
 * 处理社区相关请求
 */
async function handleCommunity(action, data) {
  switch (action) {
    case 'getComments':
      return await getComments(data)
      
    case 'addComment':
      return await addComment(data)
      
    case 'addReply':
      return await addReply(data)
      
    case 'toggleLike':
      return await toggleLike(data)
      
    default:
      return {
        success: false,
        error: '社区服务未知操作',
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

/**
 * 切换收藏状态
 */
async function toggleFavorite(params = {}) {
  const { collectionId, userId } = params
  
  if (!collectionId || !userId) {
    throw new Error('参数不完整')
  }
  
  try {
    // 检查是否已收藏
    const existing = await db.collection('user_favorites')
      .where({
        userId,
        collectionId
      })
      .get()
    
    if (existing.data.length > 0) {
      // 取消收藏
      await db.collection('user_favorites').doc(existing.data[0]._id).remove()
      return {
        success: true,
        data: { favorited: false }
      }
    } else {
      // 添加收藏
      await db.collection('user_favorites').add({
        data: {
          userId,
          collectionId,
          createTime: new Date()
        }
      })
      return {
        success: true,
        data: { favorited: true }
      }
    }
  } catch (error) {
    console.error('切换收藏状态失败:', error)
    throw error
  }
}

/**
 * 记录浏览记录
 */
async function recordView(params = {}) {
  const { collectionId, userId } = params
  
  if (!collectionId) {
    throw new Error('藏品ID不能为空')
  }
  
  try {
    // 增加浏览量
    await db.collection('collections').doc(collectionId).update({
      data: {
        views: _.db.command.inc(1)
      }
    })
    
    // 记录访问日志（如果有用户ID）
    if (userId) {
      await db.collection('user_access_logs').add({
        data: {
          userId,
          collectionId,
          action: 'view',
          createTime: new Date()
        }
      })
    }
    
    return {
      success: true,
      data: { message: '记录成功' }
    }
  } catch (error) {
    console.error('记录浏览失败:', error)
    throw error
  }
}

/**
 * 获取用户收藏列表
 */
async function getUserFavorites(params = {}) {
  const { userId, page = 1, pageSize = 10 } = params
  
  if (!userId) {
    throw new Error('用户ID不能为空')
  }
  
  try {
    const skip = (page - 1) * pageSize
    
    // 获取收藏记录
    const result = await db.collection('user_favorites')
      .where({ userId })
      .orderBy('createTime', 'desc')
      .skip(skip)
      .limit(pageSize)
      .get()
    
    // 获取藏品详情
    const collectionIds = result.data.map(item => item.collectionId)
    let collections = []
    
    if (collectionIds.length > 0) {
      const collectionsResult = await db.collection('collections')
        .where({
          _id: _.db.command.in(collectionIds)
        })
        .get()
      
      collections = collectionsResult.data.map(item => {
        // 处理时间戳
        if (item.createTime && item.createTime.$date) {
          item.createTime = new Date(item.createTime.$date).toISOString()
        }
        if (item.updateTime && item.updateTime.$date) {
          item.updateTime = new Date(item.updateTime.$date).toISOString()
        }
        return item
      })
    }
    
    return {
      success: true,
      data: {
        list: collections,
        pagination: {
          current: page,
          pageSize,
          total: collections.length,
          hasNext: false
        }
      }
    }
  } catch (error) {
    console.error('获取用户收藏失败:', error)
    throw error
  }
}

/**
 * 获取用户统计信息
 */
async function getUserStats(params = {}) {
  const { userId } = params
  
  if (!userId) {
    throw new Error('用户ID不能为空')
  }
  
  try {
    // 获取收藏数量
    const favoritesResult = await db.collection('user_favorites')
      .where({ userId })
      .count()
    
    // 获取浏览记录数量
    const viewsResult = await db.collection('user_access_logs')
      .where({ 
        userId,
        action: 'view'
      })
      .count()
    
    return {
      success: true,
      data: {
        favoritesCount: favoritesResult.total,
        viewsCount: viewsResult.total
      }
    }
  } catch (error) {
    console.error('获取用户统计失败:', error)
    throw error
  }
}

/**
 * 获取评论列表
 */
async function getComments(params = {}) {
  const { collectionId, page = 1, pageSize = 10 } = params
  
  if (!collectionId) {
    throw new Error('藏品ID不能为空')
  }
  
  try {
    const skip = (page - 1) * pageSize
    
    const result = await db.collection('community_comments')
      .where({ collectionId })
      .orderBy('createTime', 'desc')
      .skip(skip)
      .limit(pageSize)
      .get()
    
    // 转换数据格式
    const list = result.data.map(item => {
      if (item.createTime && item.createTime.$date) {
        item.createTime = new Date(item.createTime.$date).toISOString()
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
          total: list.length,
          hasNext: false
        }
      }
    }
  } catch (error) {
    console.error('获取评论失败:', error)
    throw error
  }
}

/**
 * 添加评论
 */
async function addComment(params = {}) {
  const { collectionId, userId, content } = params
  
  if (!collectionId || !userId || !content) {
    throw new Error('参数不完整')
  }
  
  try {
    const result = await db.collection('community_comments').add({
      data: {
        collectionId,
        userId,
        content,
        createTime: new Date()
      }
    })
    
    return {
      success: true,
      data: { id: result._id }
    }
  } catch (error) {
    console.error('添加评论失败:', error)
    throw error
  }
}

/**
 * 添加回复
 */
async function addReply(params = {}) {
  const { commentId, userId, content } = params
  
  if (!commentId || !userId || !content) {
    throw new Error('参数不完整')
  }
  
  try {
    const result = await db.collection('community_replies').add({
      data: {
        commentId,
        userId,
        content,
        createTime: new Date()
      }
    })
    
    return {
      success: true,
      data: { id: result._id }
    }
  } catch (error) {
    console.error('添加回复失败:', error)
    throw error
  }
}

/**
 * 切换点赞状态
 */
async function toggleLike(params = {}) {
  const { targetType, targetId, userId } = params
  
  if (!targetType || !targetId || !userId) {
    throw new Error('参数不完整')
  }
  
  try {
    // 检查是否已点赞
    const existing = await db.collection('user_likes')
      .where({
        userId,
        targetType,
        targetId
      })
      .get()
    
    if (existing.data.length > 0) {
      // 取消点赞
      await db.collection('user_likes').doc(existing.data[0]._id).remove()
      
      // 减少目标对象的点赞数
      if (targetType === 'collection') {
        await db.collection('collections').doc(targetId).update({
          data: {
            likes: _.db.command.inc(-1)
          }
        })
      }
      
      return {
        success: true,
        data: { liked: false }
      }
    } else {
      // 添加点赞
      await db.collection('user_likes').add({
        data: {
          userId,
          targetType,
          targetId,
          createTime: new Date()
        }
      })
      
      // 增加目标对象的点赞数
      if (targetType === 'collection') {
        await db.collection('collections').doc(targetId).update({
          data: {
            likes: _.db.command.inc(1)
          }
        })
      }
      
      return {
        success: true,
        data: { liked: true }
      }
    }
  } catch (error) {
    console.error('切换点赞状态失败:', error)
    throw error
  }
}