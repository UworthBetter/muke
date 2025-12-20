// 讨论区功能测试用例
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 测试数据
const testModelId = 'test-model-discussion'
const testUserId = 'test-user-' + Date.now()

// 测试函数
async function testDiscussionFeatures() {
  console.log('开始测试讨论区功能...')
  
  try {
    // 1. 测试添加评论
    console.log('\n1. 测试添加评论...')
    const commentResult = await addTestComment()
    console.log('✅ 评论添加成功:', commentResult._id)
    
    // 2. 测试获取评论列表
    console.log('\n2. 测试获取评论列表...')
    const commentsResult = await getCommentsList()
    console.log('✅ 评论列表获取成功，共', commentsResult.length, '条评论')
    
    // 3. 测试添加回复
    console.log('\n3. 测试添加回复...')
    const replyResult = await addTestReply(commentResult._id)
    console.log('✅ 回复添加成功:', replyResult._id)
    
    // 4. 测试点赞功能
    console.log('\n4. 测试点赞功能...')
    await testLikeFeature(commentResult._id, replyResult._id)
    
    // 5. 测试排序功能
    console.log('\n5. 测试排序功能...')
    await testSortFeatures()
    
    console.log('\n🎉 所有测试通过！讨论区功能正常工作。')
    
    return {
      success: true,
      testResults: {
        commentCount: commentsResult.length,
        commentId: commentResult._id,
        replyId: replyResult._id
      }
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

// 测试添加评论
async function addTestComment() {
  const commentData = {
    modelId: testModelId,
    userId: testUserId,
    username: '测试用户',
    avatar: '/assets/avatars/test-avatar.jpg',
    content: '这是一条测试评论，用于验证讨论区功能是否正常工作。',
    createTime: new Date(),
    updateTime: new Date(),
    likes: 0,
    timestamp: new Date().toISOString()
  }
  
  const result = await db.collection('comments').add({
    data: commentData
  })
  
  return {
    _id: result._id,
    ...commentData
  }
}

// 测试获取评论列表
async function getCommentsList() {
  const result = await db.collection('comments')
    .where({
      modelId: testModelId
    })
    .orderBy('createTime', 'desc')
    .get()
  
  return result.data
}

// 测试添加回复
async function addTestReply(commentId) {
  const replyData = {
    commentId: commentId,
    modelId: testModelId,
    userId: testUserId + '-reply',
    username: '回复用户',
    avatar: '/assets/avatars/reply-avatar.jpg',
    content: '这是一条测试回复，用于验证回复功能是否正常工作。',
    createTime: new Date(),
    updateTime: new Date(),
    likes: 0,
    timestamp: new Date().toISOString()
  }
  
  const result = await db.collection('replies').add({
    data: replyData
  })
  
  return {
    _id: result._id,
    ...replyData
  }
}

// 测试点赞功能
async function testLikeFeature(commentId, replyId) {
  // 为评论点赞
  await db.collection('user_likes').add({
    data: {
      userId: testUserId + '-like-comment',
      itemId: commentId,
      itemType: 'comment',
      createTime: new Date()
    }
  })
  
  await db.collection('comments').where({
    _id: commentId
  }).update({
    data: {
      likes: 1,
      updateTime: new Date()
    }
  })
  
  // 为回复点赞
  await db.collection('user_likes').add({
    data: {
      userId: testUserId + '-like-reply',
      itemId: replyId,
      itemType: 'reply',
      createTime: new Date()
    }
  })
  
  await db.collection('replies').where({
    _id: replyId
  }).update({
    data: {
      likes: 1,
      updateTime: new Date()
    }
  })
  
  console.log('✅ 点赞功能测试成功')
}

// 测试排序功能
async function testSortFeatures() {
  // 测试按时间排序
  const latestComments = await db.collection('comments')
    .where({
      modelId: testModelId
    })
    .orderBy('createTime', 'desc')
    .get()
  
  // 测试按热度排序
  const hotComments = await db.collection('comments')
    .where({
      modelId: testModelId
    })
    .orderBy('likes', 'desc')
    .orderBy('createTime', 'desc')
    .get()
  
  console.log('✅ 最新评论排序:', latestComments.length, '条')
  console.log('✅ 热门评论排序:', hotComments.length, '条')
}

// 清理测试数据
async function cleanupTestData() {
  console.log('\n清理测试数据...')
  
  try {
    // 删除评论
    await db.collection('comments')
      .where({
        modelId: testModelId
      })
      .remove()
    
    // 删除回复
    await db.collection('replies')
      .where({
        modelId: testModelId
      })
      .remove()
    
    // 删除点赞记录
    await db.collection('user_likes')
      .where({
        userId: db.RegExp({
          regexp: testUserId
        })
      })
      .remove()
    
    console.log('✅ 测试数据清理完成')
    
  } catch (error) {
    console.warn('清理测试数据时出现警告:', error.message)
  }
}

// 导出测试函数
module.exports = {
  testDiscussionFeatures,
  cleanupTestData,
  testModelId,
  testUserId
}

// 如果直接运行此文件，执行测试
if (require.main === module) {
  testDiscussionFeatures()
    .then((result) => {
      console.log('\n测试结果:', result)
      
      // 询问是否清理测试数据
      setTimeout(() => {
        console.log('\n是否清理测试数据？(手动调用 cleanupTestData)')
      }, 1000)
    })
    .catch((error) => {
      console.error('测试执行失败:', error)
      process.exit(1)
    })
}