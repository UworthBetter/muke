// 数据迁移脚本 - 将本地数据导入TCB数据库
const tcb = require('@cloudbase/node-sdk')
const collectionData = require('../packages/models/data/collectionData')

// TCB环境配置
const app = tcb.init({
  env: 'cloud1-6g9yfnola1764237'
})

const db = app.database()

async function migrateCollections() {
  try {
    console.log('开始迁移藏品数据到TCB数据库...')
    
    // 获取现有数据
    const collections = collectionData.collections
    
    // 批量导入数据
    const batchSize = 10
    for (let i = 0; i < collections.length; i += batchSize) {
      const batch = collections.slice(i, i + batchSize)
      const promises = batch.map(async (item) => {
        // 转换数据结构，添加TCB需要的字段
        const tcbItem = {
          ...item,
          _createTime: new Date(),
          _updateTime: new Date()
        }
        
        // 插入到TCB数据库
        const result = await db.collection('collections').add(tcbItem)
        console.log(`导入藏品 ${item.id}: ${item.title}`)
        return result
      })
      
      await Promise.all(promises)
      console.log(`已导入 ${Math.min(i + batchSize, collections.length)}/${collections.length} 条记录`)
    }
    
    console.log('藏品数据迁移完成！')
  } catch (error) {
    console.error('迁移失败:', error)
  }
}

async function createIndexes() {
  try {
    console.log('创建数据库索引...')
    
    // 为常用查询字段创建索引
    await db.collection('collections').createIndex({
      name: 'id_index',
      key: {
        id: 1
      }
    })
    
    await db.collection('collections').createIndex({
      name: 'category_index',
      key: {
        category: 1
      }
    })
    
    await db.collection('collections').createIndex({
      name: 'status_index',
      key: {
        status: 1
      }
    })
    
    console.log('索引创建完成！')
  } catch (error) {
    console.error('索引创建失败:', error)
  }
}

// 执行迁移
async function main() {
  console.log('=== TCB数据迁移工具 ===')
  console.log('环境:', 'cloud1-6g9yfnola1764237')
  
  await migrateCollections()
  await createIndexes()
  
  console.log('=== 迁移完成 ===')
}

// 如果是直接运行，则执行迁移
if (require.main === module) {
  main().catch(console.error)
}

module.exports = {
  migrateCollections,
  createIndexes,
  main
}