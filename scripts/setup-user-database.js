/**
 * 用户数据库设置脚本
 * 确保openid字段有唯一索引，优化用户查询性能
 */

const cloud = require('wx-server-sdk')

// 初始化云开发环境
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 设置用户集合索引
 */
async function setupUserCollectionIndexes() {
  try {
    console.log('开始设置用户集合索引...')
    
    // 检查用户集合是否存在
    const collections = await db.listCollections()
    const userCollectionExists = collections.data.some(col => col.name === 'users')
    
    if (!userCollectionExists) {
      console.log('用户集合不存在，创建集合...')
      // 创建用户集合
      await db.createCollection('users')
      console.log('用户集合创建成功')
    }
    
    // 检查openid索引是否存在
    const indexes = await db.collection('users').indexes()
    const openidIndexExists = indexes.indexes.some(index => 
      index.name === 'openid_unique' || 
      index.key.some(key => key.openid === 1)
    )
    
    if (!openidIndexExists) {
      console.log('创建openid唯一索引...')
      // 创建openid唯一索引
      await db.collection('users').createIndex({
        name: 'openid_unique',
        unique: true,
        key: {
          openid: 1
        }
      })
      console.log('openid唯一索引创建成功')
    } else {
      console.log('openid索引已存在')
    }
    
    // 创建其他常用查询字段的索引
    const commonIndexes = [
      { name: 'status_index', key: { status: 1 } },
      { name: 'createTime_index', key: { createTime: -1 } },
      { name: 'lastLoginTime_index', key: { lastLoginTime: -1 } }
    ]
    
    for (const indexConfig of commonIndexes) {
      const indexExists = indexes.indexes.some(index => index.name === indexConfig.name)
      
      if (!indexExists) {
        console.log(`创建${indexConfig.name}...`)
        await db.collection('users').createIndex(indexConfig)
        console.log(`${indexConfig.name}创建成功`)
      } else {
        console.log(`${indexConfig.name}已存在`)
      }
    }
    
    console.log('用户集合索引设置完成')
    
  } catch (error) {
    console.error('设置用户集合索引失败:', error)
    throw error
  }
}

/**
 * 验证用户数据完整性
 */
async function validateUserDataIntegrity() {
  try {
    console.log('开始验证用户数据完整性...')
    
    // 检查是否有重复的openid
    const duplicateOpenids = await db.collection('users').aggregate()
      .group({
        _id: '$openid',
        count: $.sum(1)
      })
      .match({
        count: { $gt: 1 }
      })
      .end()
    
    if (duplicateOpenids.list.length > 0) {
      console.warn('发现重复的openid:', duplicateOpenids.list)
      console.log('建议清理重复数据以确保用户识别准确性')
    } else {
      console.log('用户数据完整性验证通过，无重复openid')
    }
    
    // 检查是否有缺失openid的用户记录
    const usersWithoutOpenid = await db.collection('users').where({
      openid: db.command.exists(false)
    }).count()
    
    if (usersWithoutOpenid.total > 0) {
      console.warn(`发现${usersWithoutOpenid.total}条缺失openid的用户记录`)
      console.log('建议修复这些记录或将其标记为无效')
    } else {
      console.log('所有用户记录都有有效的openid')
    }
    
    console.log('用户数据完整性验证完成')
    
  } catch (error) {
    console.error('验证用户数据完整性失败:', error)
  }
}

/**
 * 运行数据库设置
 */
async function runDatabaseSetup() {
  try {
    console.log('🚀 开始用户数据库设置...')
    
    await setupUserCollectionIndexes()
    await validateUserDataIntegrity()
    
    console.log('✅ 用户数据库设置完成')
    
  } catch (error) {
    console.error('❌ 用户数据库设置失败:', error)
    throw error
  }
}

// 导出函数
module.exports = {
  setupUserCollectionIndexes,
  validateUserDataIntegrity,
  runDatabaseSetup
}

// 如果直接运行此文件，则执行设置
if (typeof require !== 'undefined' && require.main === module) {
  runDatabaseSetup().catch(error => {
    console.error('数据库设置执行失败:', error)
    process.exit(1)
  })
}