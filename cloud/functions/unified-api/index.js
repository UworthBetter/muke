const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()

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

  try {
    switch (service) {
      case 'collections':
        return await handleCollections(action, data, wxContext)
      case 'users':
        return await handleUsers(action, data, wxContext)
      case 'community':
        return await handleCommunity(action, data, wxContext)
      default:
        return { success: false, error: '未知服务', data: null }
    }
  } catch (error) {
    console.error('统一API错误:', error)
    return { success: false, error: error.message, data: null }
  }
}

// ── 通用 ──────────────────────────────────────────────────────────────

async function msgSecCheck(content) {
  try {
    const result = await cloud.openapi.security.msgSecCheck({
      content: String(content).slice(0, 500)
    })
    if (result && result.result && result.result.suggest === 'pass') {
      return { safe: true }
    }
    return { safe: false, reason: '内容包含不合规信息，请修改后重试' }
  } catch (err) {
    console.error('内容安全检查失败:', err)
    return { safe: true }
  }
}

async function findUserByOpenId(openId) {
  let r = await db.collection('users').where({ openId }).get()
  if (r.data.length > 0) return r.data[0]
  r = await db.collection('users').where({ openid: openId }).get()
  if (r.data.length > 0) return r.data[0]
  return null
}

// ── 藏品服务 ──────────────────────────────────────────────────────────

async function handleCollections(action, data, wxContext) {
  switch (action) {
    case 'getList': return await getCollectionsList(data)
    case 'getById': return await getCollectionById(data)
    case 'search': return await searchCollections(data)
    case 'getHot': return await getHotCollections(data)
    case 'getUserFavorites': return await getUserFavorites(data, wxContext.OPENID)
    case 'toggleFavorite': return await toggleFavorite(data, wxContext.OPENID)
    case 'removeFavorite': return await removeFavorite(data, wxContext.OPENID)
    default: return { success: false, error: '藏品服务未知操作', data: null }
  }
}

async function getCollectionsList(params = {}) {
  const { page = 1, pageSize = 10, type, keyword, sortBy = 'createTime', sortOrder = 'desc' } = params

  const query = { status: 'active' }
  if (type && type !== 'all') query.type = type
  if (keyword && keyword.trim()) {
    query.title = db.RegExp({ regexp: keyword, options: 'i' })
  }

  const skip = (page - 1) * pageSize
  const countResult = await db.collection('collections').where(query).count()
  const dataResult = await db.collection('collections').where(query)
    .orderBy(sortBy, sortOrder).skip(skip).limit(pageSize).get()

  return {
    success: true,
    data: {
      list: dataResult.data,
      pagination: {
        current: page, pageSize,
        total: countResult.total,
        hasNext: skip + pageSize < countResult.total
      }
    }
  }
}

async function getCollectionById(params = {}) {
  const { id } = params
  if (!id) throw new Error('藏品ID不能为空')

  // 先尝试 doc(id)，再尝试 where 查询
  let item = null
  try {
    const result = await db.collection('collections').doc(id).get()
    item = result.data
  } catch (e) {
    const result = await db.collection('collections').where({ id, status: 'active' }).get()
    if (result.data.length > 0) item = result.data[0]
  }

  if (!item) return { success: true, data: null }
  return { success: true, data: item }
}

async function searchCollections(params = {}) {
  const { keyword, page = 1, pageSize = 10 } = params
  if (!keyword || !keyword.trim()) return getCollectionsList({ page, pageSize })

  const searchQuery = _.or([
    { title: db.RegExp({ regexp: keyword, options: 'i' }) },
    { description: db.RegExp({ regexp: keyword, options: 'i' }) },
    { tags: db.RegExp({ regexp: keyword, options: 'i' }) },
    { creator: db.RegExp({ regexp: keyword, options: 'i' }) }
  ])

  const skip = (page - 1) * pageSize
  const countResult = await db.collection('collections').where(searchQuery).count()
  const dataResult = await db.collection('collections').where(searchQuery)
    .orderBy('createTime', 'desc').skip(skip).limit(pageSize).get()

  return {
    success: true,
    data: {
      list: dataResult.data,
      pagination: {
        current: page, pageSize,
        total: countResult.total,
        hasNext: skip + pageSize < countResult.total
      }
    }
  }
}

async function getHotCollections(params = {}) {
  const { limit = 6 } = params
  const result = await db.collection('collections')
    .where({ status: 'active' })
    .orderBy('viewCount', 'desc')
    .orderBy('favoriteCount', 'desc')
    .limit(limit)
    .get()

  return {
    success: true,
    data: {
      list: result.data,
      pagination: { current: 1, pageSize: limit, total: result.data.length, hasNext: false }
    }
  }
}

// ── 用户服务 ──────────────────────────────────────────────────────────

async function handleUsers(action, data, wxContext) {
  const callerOpenId = wxContext.OPENID
  switch (action) {
    case 'getUserInfo': return await getUserInfo(data, callerOpenId)
    case 'toggleFavorite': return await toggleFavorite(data, callerOpenId)
    case 'getFavorites': return await getUserFavorites(data, callerOpenId)
    case 'recordView': return await recordView(data, callerOpenId)
    case 'getUserStats': return await getUserStats(data, callerOpenId)
    default: return { success: false, error: '用户服务未知操作', data: null }
  }
}

async function getUserInfo(params, callerOpenId) {
  const userRecord = await findUserByOpenId(callerOpenId)
  if (!userRecord) return { success: true, data: null }
  return { success: true, data: { user: userRecord } }
}

async function toggleFavorite(params, callerOpenId) {
  const { collectionId } = params
  if (!collectionId) throw new Error('藏品ID不能为空')

  const userRecord = await findUserByOpenId(callerOpenId)
  if (!userRecord) throw new Error('用户未找到')

  const userId = userRecord._id
  const existing = await db.collection('user_favorites')
    .where({ userId, collectionId }).get()

  if (existing.data.length > 0) {
    await db.collection('user_favorites').doc(existing.data[0]._id).remove()
    await db.collection('collections').doc(collectionId).update({
      data: { favoriteCount: _.inc(-1) }
    }).catch(() => {})
    return { success: true, data: { isFavorite: false } }
  } else {
    await db.collection('user_favorites').add({
      data: { userId, collectionId, openId: callerOpenId, createTime: db.serverDate() }
    })
    await db.collection('collections').doc(collectionId).update({
      data: { favoriteCount: _.inc(1) }
    }).catch(() => {})
    return { success: true, data: { isFavorite: true } }
  }
}

async function getUserFavorites(params, callerOpenId) {
  const { page = 1, pageSize = 10 } = params
  const userRecord = await findUserByOpenId(callerOpenId)
  if (!userRecord) return { success: true, data: { list: [], pagination: { current: 1, pageSize, total: 0, hasNext: false } } }

  const skip = (page - 1) * pageSize
  const result = await db.collection('user_favorites')
    .where({ userId: userRecord._id })
    .orderBy('createTime', 'desc').skip(skip).limit(pageSize).get()

  const collectionIds = result.data.map(item => item.collectionId)
  let collections = []
  if (collectionIds.length > 0) {
    const r = await db.collection('collections').where({ _id: _.in(collectionIds) }).get()
    collections = r.data
  }

  return {
    success: true,
    data: {
      list: collections,
      pagination: { current: page, pageSize, total: collections.length, hasNext: false }
    }
  }
}

async function removeFavorite(params, callerOpenId) {
  const { collectionId } = params
  if (!collectionId) throw new Error('藏品ID不能为空')

  const userRecord = await findUserByOpenId(callerOpenId)
  if (!userRecord) throw new Error('用户未找到')

  const existing = await db.collection('user_favorites')
    .where({ userId: userRecord._id, collectionId }).get()

  if (existing.data.length > 0) {
    await db.collection('user_favorites').doc(existing.data[0]._id).remove()
    await db.collection('collections').doc(collectionId).update({
      data: { favoriteCount: _.inc(-1) }
    }).catch(() => {})
  }

  return { success: true, data: { isFavorite: false } }
}

async function recordView(params, callerOpenId) {
  const { collectionId, page: pageName } = params
  if (!collectionId) throw new Error('藏品ID不能为空')

  await db.collection('collections').doc(collectionId).update({
    data: { viewCount: _.inc(1) }
  }).catch(() => {})

  const userRecord = await findUserByOpenId(callerOpenId)
  if (userRecord) {
    await db.collection('user_access_logs').add({
      data: {
        userId: userRecord._id,
        openId: callerOpenId,
        collectionId,
        page: pageName || '',
        action: 'view',
        createTime: db.serverDate()
      }
    }).catch(() => {})
  }

  return { success: true, data: { message: '记录成功' } }
}

async function getUserStats(params, callerOpenId) {
  const userRecord = await findUserByOpenId(callerOpenId)
  if (!userRecord) return { success: true, data: { collectionCount: 0, followCount: 0, fansCount: 0 } }

  const [favResult, viewResult] = await Promise.all([
    db.collection('user_favorites').where({ userId: userRecord._id }).count(),
    db.collection('user_access_logs').where({ userId: userRecord._id, action: 'view' }).count()
  ])

  return {
    success: true,
    data: { collectionCount: favResult.total, followCount: 0, fansCount: 0, viewsCount: viewResult.total }
  }
}

// ── 社区/评论服务 ────────────────────────────────────────────────────

async function handleCommunity(action, data, wxContext) {
  switch (action) {
    case 'getComments': return await getCommunityComments(data)
    case 'addComment': return await addCommunityComment(data, wxContext)
    case 'addReply': return await addReply(data, wxContext)
    case 'toggleLike': return await toggleCommentLike(data, wxContext)
    case 'getPosts': return await getPosts(data)
    case 'addPost': return await addPost(data, wxContext)
    case 'getPostById': return await getPostById(data, wxContext)
    case 'togglePostLike': return await togglePostLike(data, wxContext)
    case 'toggleFollow': return await toggleFollow(data, wxContext)
    case 'reportContent': return await reportContent(data, wxContext)
    case 'submitFeedback': return await submitFeedback(data, wxContext)
    default: return { success: false, error: '社区服务未知操作', data: null }
  }
}

async function getComments(params = {}) {
  const { modelId, collectionId, page = 1, pageSize = 10, sort = 'latest' } = params
  const targetId = modelId || collectionId
  if (!targetId) throw new Error('藏品ID不能为空')

  const skip = (page - 1) * pageSize
  const orderField = sort === 'hot' ? 'likeCount' : 'createTime'
  const orderDir = 'desc'

  const countResult = await db.collection('comments').where({ modelId: targetId }).count()
  const result = await db.collection('comments').where({ modelId: targetId })
    .orderBy(orderField, orderDir).skip(skip).limit(pageSize).get()

  // 为每条评论获取回复数
  const comments = await Promise.all(result.data.map(async (comment) => {
    const replyCount = await db.collection('replies').where({ commentId: comment._id }).count()
    return { ...comment, replyCount: replyCount.total }
  }))

  return {
    success: true,
    data: {
      comments,
      total: countResult.total,
      hasMore: skip + pageSize < countResult.total
    }
  }
}

// 社区帖子评论 - 从 community_comments 集合读取
async function getCommunityComments(params = {}) {
  const { modelId, collectionId, page = 1, pageSize = 10, sort = 'latest' } = params
  const postId = modelId || collectionId
  if (!postId) throw new Error('帖子ID不能为空')

  const skip = (page - 1) * pageSize
  const orderField = sort === 'hot' ? 'likeCount' : 'createTime'

  const countResult = await db.collection('community_comments').where({ postId }).count()
  const result = await db.collection('community_comments').where({ postId })
    .orderBy(orderField, 'desc').skip(skip).limit(pageSize).get()

  return {
    success: true,
    data: {
      comments: result.data,
      total: countResult.total,
      hasMore: skip + pageSize < countResult.total
    }
  }
}

// 社区帖子评论 - 写入 community_comments 集合
async function addCommunityComment(params, wxContext) {
  const { modelId, content } = params
  const postId = modelId
  if (!postId || !content) throw new Error('参数不完整')

  const check = await msgSecCheck(content)
  if (!check.safe) throw new Error(check.reason)

  const callerOpenId = wxContext.OPENID
  let username = '微信用户', userAvatar = '', userId = ''

  const userRecord = await findUserByOpenId(callerOpenId)
  if (userRecord) {
    userId = userRecord._id
    username = userRecord.nickName || '微信用户'
    userAvatar = userRecord.avatarUrl || ''
  } else {
    userId = callerOpenId
  }

  const commentData = {
    postId,
    userId,
    openId: callerOpenId,
    username,
    userAvatar,
    content,
    likeCount: 0,
    createTime: db.serverDate()
  }

  const result = await db.collection('community_comments').add({ data: commentData })

  db.collection('community_posts').doc(postId).update({
    data: { commentCount: _.inc(1) }
  }).catch(() => {})

  return {
    success: true,
    data: {
      commentId: result._id,
      username, avatar: userAvatar, content, userId
    }
  }
}

async function addComment(params, wxContext) {
  const { modelId, content } = params
  if (!modelId || !content) throw new Error('参数不完整')

  const check = await msgSecCheck(content)
  if (!check.safe) throw new Error(check.reason)

  const callerOpenId = wxContext.OPENID

  // 查找用户
  let username = '微信用户'
  let userAvatar = ''
  let userId = ''

  const userRecord = await findUserByOpenId(callerOpenId)
  if (userRecord) {
    userId = userRecord._id
    username = userRecord.nickName || '微信用户'
    userAvatar = userRecord.avatarUrl || ''
  } else {
    // 尝试从访问日志查找
    const logResult = await db.collection('user_access_logs')
      .where({ openId: callerOpenId }).orderBy('createTime', 'desc').limit(1).get()
    if (logResult.data.length > 0) {
      userId = logResult.data[0].userId || callerOpenId
    } else {
      userId = callerOpenId
    }
  }

  const commentData = {
    modelId,
    userId,
    openId: callerOpenId,
    username,
    avatar: userAvatar,
    content,
    likeCount: 0,
    replyCount: 0,
    createTime: db.serverDate()
  }

  const result = await db.collection('comments').add({ data: commentData })

  // 更新藏品的评论计数
  try {
    await db.collection('collections').where({ _id: modelId }).update({
      data: { commentCount: _.inc(1) }
    })
  } catch (e) { /* 藏品可能不存在 */ }

  // 记录用户行为
  await db.collection('user_actions').add({
    data: {
      userId, openId: callerOpenId,
      action: 'comment', targetId: modelId,
      createTime: db.serverDate()
    }
  }).catch(() => {})

  return {
    success: true,
    data: {
      commentId: result._id,
      username, avatar: userAvatar, content,
      userLevel: (userRecord && userRecord.userLevel) || '普通用户',
      isAnonymous: !userRecord
    }
  }
}

async function addReply(params, wxContext) {
  const { commentId, content } = params
  if (!commentId || !content) throw new Error('参数不完整')

  const check = await msgSecCheck(content)
  if (!check.safe) throw new Error(check.reason)

  const callerOpenId = wxContext.OPENID

  let username = '微信用户'
  let userAvatar = ''
  let userId = ''

  const userRecord = await findUserByOpenId(callerOpenId)
  if (userRecord) {
    userId = userRecord._id
    username = userRecord.nickName || '微信用户'
    userAvatar = userRecord.avatarUrl || ''
  } else {
    userId = callerOpenId
  }

  const replyData = {
    commentId,
    userId,
    openId: callerOpenId,
    username,
    avatar: userAvatar,
    content,
    likeCount: 0,
    createTime: db.serverDate()
  }

  const result = await db.collection('replies').add({ data: replyData })

  // 更新评论的回复计数
  await db.collection('comments').doc(commentId).update({
    data: { replyCount: _.inc(1) }
  }).catch(() => {})

  // 记录用户行为
  await db.collection('user_actions').add({
    data: {
      userId, openId: callerOpenId,
      action: 'reply', targetId: commentId,
      createTime: db.serverDate()
    }
  }).catch(() => {})

  return {
    success: true,
    data: {
      replyId: result._id,
      username, avatar: userAvatar, content
    }
  }
}

async function toggleCommentLike(params, wxContext) {
  const { itemId, itemType = 'comment' } = params
  if (!itemId) throw new Error('参数不完整')

  const callerOpenId = wxContext.OPENID
  const userRecord = await findUserByOpenId(callerOpenId)
  const userId = userRecord ? userRecord._id : callerOpenId

  const existing = await db.collection('user_likes')
    .where({ userId, itemType, itemId }).get()

  const targetCollection = itemType === 'reply' ? 'replies' : 'comments'

  if (existing.data.length > 0) {
    await db.collection('user_likes').doc(existing.data[0]._id).remove()
    await db.collection(targetCollection).doc(itemId).update({
      data: { likeCount: _.inc(-1) }
    }).catch(() => {})
    return { success: true, data: { isLiked: false } }
  } else {
    await db.collection('user_likes').add({
      data: { userId, openId: callerOpenId, itemType, itemId, createTime: db.serverDate() }
    })
    await db.collection(targetCollection).doc(itemId).update({
      data: { likeCount: _.inc(1) }
    }).catch(() => {})
    return { success: true, data: { isLiked: true } }
  }
}

async function getPosts(params = {}) {
  const { page = 1, pageSize = 10 } = params
  const skip = (page - 1) * pageSize
  const result = await db.collection('community_posts')
    .orderBy('createTime', 'desc').skip(skip).limit(pageSize).get()

  return {
    success: true,
    data: result.data,
    hasMore: result.data.length >= pageSize
  }
}

async function addPost(params, wxContext) {
  const { title, content, images = [], tags = [], category = 'general' } = params
  if (!title || !content) throw new Error('标题和内容不能为空')

  const titleCheck = await msgSecCheck(title)
  if (!titleCheck.safe) throw new Error('标题' + titleCheck.reason)
  const contentCheck = await msgSecCheck(content)
  if (!contentCheck.safe) throw new Error(contentCheck.reason)

  const callerOpenId = wxContext.OPENID
  let username = '微信用户', userAvatar = '', userId = ''

  const userRecord = await findUserByOpenId(callerOpenId)
  if (userRecord) {
    userId = userRecord._id
    username = userRecord.nickName || '微信用户'
    userAvatar = userRecord.avatarUrl || ''
  } else {
    userId = callerOpenId
  }

  const postData = {
    userId, openId: callerOpenId, username, userAvatar,
    title, content, images, tags, category,
    likeCount: 0, commentCount: 0, viewCount: 0,
    createTime: db.serverDate()
  }

  const result = await db.collection('community_posts').add({ data: postData })
  return { success: true, data: { _id: result._id, ...postData } }
}

async function submitFeedback(params = {}, wxContext) {
  const { type = '功能建议', content = '', images = [], contact = '' } = params
  const trimmedContent = String(content).trim()
  if (!trimmedContent) throw new Error('反馈内容不能为空')
  if (trimmedContent.length > 500) throw new Error('反馈内容不能超过500字')

  const callerOpenId = wxContext.OPENID
  const userRecord = callerOpenId ? await findUserByOpenId(callerOpenId) : null

  const result = await db.collection('feedback').add({
    data: {
      type,
      content: trimmedContent,
      images: Array.isArray(images) ? images.slice(0, 3) : [],
      contact,
      userId: userRecord ? userRecord._id : '',
      openId: callerOpenId || '',
      status: 'pending',
      createTime: db.serverDate()
    }
  })

  return { success: true, data: { feedbackId: result._id } }
}

// ── 帖子详情相关 ────────────────────────────────────────────────────

async function getPostById(params = {}, wxContext) {
  const { postId } = params
  if (!postId) throw new Error('帖子ID不能为空')

  let item = null
  try {
    const result = await db.collection('community_posts').doc(postId).get()
    item = result.data
  } catch (e) {
    // doc 不存在则尝试 where 查询
    const result = await db.collection('community_posts').where({ _id: postId }).get()
    if (result.data.length > 0) item = result.data[0]
  }

  if (!item) return { success: true, data: null }

  // 查询当前用户是否已点赞该帖子
  let isLiked = false
  const callerOpenId = wxContext.OPENID
  if (callerOpenId) {
    const userRecord = await findUserByOpenId(callerOpenId)
    if (userRecord) {
      const likeResult = await db.collection('user_likes')
        .where({ userId: userRecord._id, itemType: 'post', itemId: postId }).get()
      isLiked = likeResult.data.length > 0
    }
  }

  // 查询当前用户是否已关注帖子作者
  let isFollowing = false
  if (item.userId && callerOpenId) {
    const userRecord = await findUserByOpenId(callerOpenId)
    if (userRecord && userRecord._id !== item.userId) {
      const followResult = await db.collection('user_follows')
        .where({ followerId: userRecord._id, targetUserId: item.userId }).get()
      isFollowing = followResult.data.length > 0
    }
  }

  // 增加浏览量（异步，不阻塞返回）
  db.collection('community_posts').doc(postId).update({
    data: { viewCount: _.inc(1) }
  }).catch(() => {})

  // 记录浏览日志
  if (callerOpenId) {
    const userRecord = await findUserByOpenId(callerOpenId)
    if (userRecord) {
      db.collection('user_access_logs').add({
        data: {
          userId: userRecord._id, openId: callerOpenId,
          collectionId: postId, page: 'post-detail', action: 'view',
          createTime: db.serverDate()
        }
      }).catch(() => {})
    }
  }

  return { success: true, data: { ...item, isLiked, isFollowing } }
}

async function togglePostLike(params, wxContext) {
  const { postId } = params
  if (!postId) throw new Error('帖子ID不能为空')

  const callerOpenId = wxContext.OPENID
  const userRecord = await findUserByOpenId(callerOpenId)
  if (!userRecord) throw new Error('用户未找到')

  const userId = userRecord._id
  const existing = await db.collection('user_likes')
    .where({ userId, itemType: 'post', itemId: postId }).get()

  if (existing.data.length > 0) {
    await db.collection('user_likes').doc(existing.data[0]._id).remove()
    await db.collection('community_posts').doc(postId).update({
      data: { likeCount: _.inc(-1) }
    }).catch(() => {})
    return { success: true, data: { isLiked: false } }
  } else {
    await db.collection('user_likes').add({
      data: { userId, openId: callerOpenId, itemType: 'post', itemId: postId, createTime: db.serverDate() }
    })
    await db.collection('community_posts').doc(postId).update({
      data: { likeCount: _.inc(1) }
    }).catch(() => {})
    return { success: true, data: { isLiked: true } }
  }
}

async function toggleFollow(params, wxContext) {
  const { targetUserId } = params
  if (!targetUserId) throw new Error('目标用户ID不能为空')

  const callerOpenId = wxContext.OPENID
  const userRecord = await findUserByOpenId(callerOpenId)
  if (!userRecord) throw new Error('用户未找到')

  const followerId = userRecord._id
  if (followerId === targetUserId) return { success: false, error: '不能关注自己' }

  const existing = await db.collection('user_follows')
    .where({ followerId, targetUserId }).get()

  if (existing.data.length > 0) {
    await db.collection('user_follows').doc(existing.data[0]._id).remove()
    return { success: true, data: { isFollowing: false } }
  } else {
    await db.collection('user_follows').add({
      data: { followerId, openId: callerOpenId, targetUserId, createTime: db.serverDate() }
    })
    return { success: true, data: { isFollowing: true } }
  }
}

async function reportContent(params, wxContext) {
  const { targetId, targetType = 'post', reason } = params
  if (!targetId || !reason) throw new Error('参数不完整')

  const callerOpenId = wxContext.OPENID
  const userRecord = await findUserByOpenId(callerOpenId)
  const userId = userRecord ? userRecord._id : callerOpenId

  await db.collection('content_reports').add({
    data: {
      reporterId: userId, openId: callerOpenId,
      targetId, targetType, reason,
      status: 'pending', createTime: db.serverDate()
    }
  })

  return { success: true, data: { message: '举报已提交' } }
}
