/**
 * 云存储迁移执行脚本
 * 用于批量上传本地模型文件到云存储
 */

const cloudStorageMigrator = require('../utils/cloudStorageMigrator')
const logger = require('../utils/logger').createPageLogger('CloudMigrationScript')

/**
 * 执行云存储迁移
 */
async function migrateToCloudStorage() {
  logger.info('开始执行云存储迁移...')
  
  try {
    // 执行模型文件迁移
    const migrationResult = await cloudStorageMigrator.migrateModels()
    
    // 输出迁移结果
    const status = cloudStorageMigrator.getMigrationStatus()
    logger.info('云存储迁移完成', status)
    
    // 输出文件映射表
    const mappingTable = cloudStorageMigrator.exportMappingTable()
    logger.info('文件映射表:', mappingTable)
    
    // 生成迁移报告
    generateMigrationReport(status, mappingTable)
    
    return {
      success: true,
      status: status,
      mapping: mappingTable
    }
    
  } catch (error) {
    logger.error('云存储迁移失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

/**
 * 生成迁移报告
 */
function generateMigrationReport(status, mapping) {
  console.log('\n' + '='.repeat(60))
  console.log('📊 云存储迁移报告')
  console.log('='.repeat(60))
  
  console.log(`📁 迁移统计:`)
  console.log(`   📋 总文件数: ${status.totalFiles}`)
  console.log(`   ✅ 成功上传: ${status.uploaded}`)
  console.log(`   ❌ 上传失败: ${status.failed}`)
  console.log(`   ⏭️  跳过文件: ${status.skipped}`)
  console.log(`   📈 成功率: ${status.totalFiles > 0 ? ((status.uploaded / status.totalFiles) * 100).toFixed(1) + '%' : '0%'}`)
  
  console.log(`\n🗂️ 文件映射详情:`)
  Object.entries(mapping).forEach(([localPath, info]) => {
    console.log(`   📄 ${localPath}`)
    console.log(`     ↳ 云存储路径: ${info.cloudPath}`)
    console.log(`     ↳ 文件ID: ${info.fileID}`)
    console.log(`     ↳ 类型: ${info.type}`)
  })
  
  console.log(`\n💡 使用说明:`)
  console.log(`   1. 在代码中使用云存储路径替换本地路径`)
  console.log(`   2. 使用 cloudDataManager.getModelUrl() 获取动态链接`)
  console.log(`   3. 支持本地降级，确保应用稳定性`)
  
  console.log('='.repeat(60) + '\n')
}

/**
 * 检查迁移状态
 */
function checkMigrationStatus() {
  const status = cloudStorageMigrator.getMigrationStatus()
  const mapping = cloudStorageMigrator.getFileMapping()
  
  console.log('\n🔍 当前迁移状态检查:')
  console.log(`   总文件数: ${status.totalFiles}`)
  console.log(`   已上传: ${status.uploaded}`)
  console.log(`   失败: ${status.failed}`)
  
  if (status.failed > 0) {
    console.log(`\n⚠️ 有 ${status.failed} 个文件上传失败，详情:`)
    Object.entries(mapping).forEach(([path, info]) => {
      if (info.error) {
        console.log(`   ❌ ${path}: ${info.error}`)
      }
    })
  }
  
  return { status, mapping }
}

/**
 * 获取迁移配置建议
 */
function getMigrationSuggestions() {
  const suggestions = [
    {
      type: '代码更新',
      description: '将硬编码的本地路径替换为云存储路径',
      example: {
        before: "modelPath: '/assets/models/穆桂英.glb'",
        after: "modelPath: 'cloud://your-env-id/models/穆桂英.glb'"
      }
    },
    {
      type: '动态加载',
      description: '使用 cloudDataManager 获取动态链接',
      example: {
        code: "const modelUrl = await cloudDataManager.getModelUrl('穆桂英')"
      }
    },
    {
      type: '错误处理',
      description: '添加云存储加载失败时的降级方案',
      example: {
        code: "try { cloudUrl } catch { localUrl }"
      }
    }
  ]
  
  console.log('\n💡 迁移配置建议:')
  suggestions.forEach((suggestion, index) => {
    console.log(`\n${index + 1}. ${suggestion.type}: ${suggestion.description}`)
    if (suggestion.example.before) {
      console.log(`   修改前: ${suggestion.example.before}`)
      console.log(`   修改后: ${suggestion.example.after}`)
    } else {
      console.log(`   示例: ${suggestion.example.code}`)
    }
  })
}

// 导出函数供其他模块使用
module.exports = {
  migrateToCloudStorage,
  checkMigrationStatus,
  getMigrationSuggestions
}

// 如果直接运行此脚本，则执行迁移
if (require.main === module) {
  console.log('🚀 启动云存储迁移脚本...')
  migrateToCloudStorage()
    .then(result => {
      if (result.success) {
        console.log('🎉 云存储迁移执行完成！')
        getMigrationSuggestions()
      } else {
        console.error('❌ 迁移执行失败:', result.error)
      }
    })
    .catch(error => {
      console.error('💥 迁移脚本执行异常:', error)
    })
}