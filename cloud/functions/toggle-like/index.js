const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

// 云函数入口函数
exports.main = async (event, context) => {
  const { itemId, itemType, userId } = event
  
  if (!itemId || !itemType || !userId) {
    return {
      success: false,
      error: '参数不完整'
    }
  }
  
  try {
    // 确定集合名称
    const collectionName = itemType === 'comment' ? 'comments' : 'replies'
    
    // 检查用户是否已经点赞
    const likeRecord = await db.collection('user_likes').where({
      userId: userId,
      itemId: itemId,
      itemType: itemType
    }).get()
    
    const isLiked = likeRecord.data.length > 0
    
    if (isLiked) {
      // 取消点赞
      await db.collection('user_likes').where({
        userId: userId,
        itemId: itemId,
        itemType: itemType
      }).remove()
      
      // 减少点赞数
      await db.collection(collectionName).where({
        _id: itemId
      }).update({
        data: {
          likes: _.inc(-1),
          updateTime: new Date()
        }
      })
      
      return {
        success: true,
        data: {
          liked: false,
          likesChange: -1
        }
      }
      
    } else {
      // 添加点赞
      await db.collection('user_likes').add({
        data: {
          userId: userId,
          itemId: itemId,
          itemType: itemType,
          createTime: new Date()
        }
      })
      
      // 增加点赞数
      await db.collection(collectionName).where({
        _id: itemId
      }).update({
        data: {
          likes: _.inc(1),
          updateTime: new Date()
        }
      })
      
      // 记录用户行为
      await _recordUserAction(userId, null, 'like', {
        targetId: itemId,
        targetType: itemType
      })
      
      return {
        success: true,
        data: {
          liked: true,
          likesChange: 1
        }
      }
    }
    
  } catch (error) {
    console.error('点赞操作失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

// 记录用户行为
async function _recordUserAction(userId, modelId, actionType, extraData = {}) {
  try {
    await db.collection('user_actions').add({
      data: {
        userId: userId,
        modelId: modelId,
        actionType: actionType,
        ...extraData,
        timestamp: new Date(),
        createTime: new Date()
      }
    })
    
    console.log(`用户${userId}的${actionType}行为已记录`)
    
  } catch (error) {
    console.error('记录用户行为失败:', error)
    // 不抛出错误，避免影响主要功能
  }
}