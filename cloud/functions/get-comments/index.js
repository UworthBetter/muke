const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

// 云函数入口函数
exports.main = async (event, context) => {
  const { modelId, page = 1, pageSize = 10, sort = 'latest' } = event
  
  if (!modelId) {
    return {
      success: false,
      error: '模型ID不能为空'
    }
  }
  
  try {
    // 构建基础查询
    let query = db.collection('comments').where({
      modelId: modelId
    })
    
    // 添加排序
    if (sort === 'hot') {
      query = query.orderBy('likes', 'desc').orderBy('createTime', 'desc')
    } else {
      query = query.orderBy('createTime', 'desc')
    }
    
    // 添加分页
    const skip = (page - 1) * pageSize
    query = query.skip(skip).limit(pageSize)
    
    // 执行查询
    const result = await query.get()
    
    // 获取总数
    const countResult = await db.collection('comments').where({
      modelId: modelId
    }).count()
    
    // 处理评论数据，添加时间格式化等信息
    const comments = await Promise.all(result.data.map(async comment => {
      // 获取回复数量
      const repliesCount = await db.collection('replies').where({
        commentId: comment._id
      }).count()
      
      // 计算时间差
      const timeAgo = _getTimeAgo(comment.createTime)
      
      return {
        ...comment,
        timeAgo: timeAgo,
        replyCount: repliesCount.total || 0,
        isLiked: false // 这里应该查询用户是否点赞，暂时设为false
      }
    }))
    
    // 判断是否还有更多数据
    const hasMore = result.data.length >= pageSize
    
    return {
      success: true,
      data: {
        comments: comments,
        total: countResult.total || 0,
        hasMore: hasMore,
        page: page,
        pageSize: pageSize
      }
    }
    
  } catch (error) {
    console.error('获取评论失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

// 计算时间差的辅助函数
function _getTimeAgo(timestamp) {
  const now = Date.now()
  const time = timestamp instanceof Date ? timestamp.getTime() : 
               (timestamp.$date ? timestamp.$date : timestamp)
  const diff = now - time
  
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  const months = Math.floor(diff / 2592000000)
  
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 30) return `${days}天前`
  if (months < 12) return `${months}个月前`
  return '1年前'
}