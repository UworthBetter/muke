# 项目架构优化文档

## 架构概述
经过优化后的项目采用统一的服务层架构，整合了云端和本地数据管理，提供了清晰的功能模块划分和简化的部署流程。

## 目录结构优化

### 新的目录结构
```
example/
├── config/                 # 统一配置文件
│   └── project.config.js   # 项目主配置
├── utils/                  # 工具类（简化）
│   ├── unifiedService.js   # 统一云服务层
│   ├── dataManager.js      # 统一数据管理器
│   └── logger.js          # 日志工具
├── scripts/                # 部署脚本
│   └── deploy.js          # 统一部署脚本
├── docs/                   # 文档目录
│   └── ARCHITECTURE.md    # 架构文档
└── [其他原有目录保持不变]
```

### 移除的冗余文件
- `utils/cloudService.js` → 整合到 `unifiedService.js`
- `utils/tcbService.js` → 整合到 `unifiedService.js`  
- `utils/tcbDataManager.js` → 整合到 `dataManager.js`
- 多个重复的部署指南文档

## 统一配置管理

### 配置文件 (`config/project.config.js`)
集中管理所有配置项：
- 小程序基本信息
- 云开发配置
- 页面路由配置
- API接口配置
- 错误处理配置
- 性能优化配置
- 部署配置

### 配置优势
1. **一致性**: 所有配置集中管理，避免分散
2. **可维护性**: 修改配置只需在一个文件中进行
3. **环境适配**: 支持开发/生产环境不同配置
4. **类型安全**: 完整的配置结构定义

## 统一服务层架构

### 服务层设计
```
小程序页面
    ↓
统一数据管理器 (dataManager.js)
    ├── 云端数据 (unifiedService.js)
    └── 本地数据 (collectionData.js)
```

### 核心服务类

#### 1. UnifiedService (`utils/unifiedService.js`)
- 整合了原有的 cloudService 和 tcbService
- 提供统一的API调用接口
- 内置错误处理和重试机制
- 支持配置驱动的服务管理

#### 2. DataManager (`utils/dataManager.js`)
- 智能数据源选择（云端/本地）
- 自动降级机制
- 统一的数据访问接口
- 完整的错误处理

### API调用方式优化

#### 优化前（分散调用）
```javascript
// 页面中需要判断使用哪个服务
if (app.globalData.isCloudAvailable) {
  await tcbDataManager.getCollectionById(id)
} else {
  await localDataManager.getCollectionById(id)
}
```

#### 优化后（统一调用）
```javascript
// 页面中统一调用
await dataManager.getCollectionById(id)
// 数据管理器自动选择最优数据源
```

## 简化部署流程

### 新的部署命令
```bash
# 完整部署
npm run deploy:all

# 仅部署云函数
npm run deploy:functions

# 部署帮助
npm run deploy:help
```

### 部署脚本特性
1. **环境检查**: 自动检查部署环境完整性
2. **构建验证**: 确保代码质量
3. **批量部署**: 支持云函数批量部署
4. **结果验证**: 部署后自动验证
5. **日志记录**: 完整的部署日志

## 错误处理机制优化

### 统一错误处理
```javascript
// 所有操作都返回标准化的错误对象
{
  code: 'ERROR_CODE',
  message: '错误描述',
  operation: '操作名称',
  params: { /* 操作参数 */ },
  timestamp: '时间戳',
  useCloud: true/false
}
```

### 多级降级策略
1. **云端操作失败** → 自动重试（最多3次）
2. **重试失败** → 降级到本地数据
3. **本地数据失败** → 返回友好错误信息

## 性能优化配置

### 缓存策略
- 启用数据缓存（TTL: 5分钟）
- 支持懒加载和预加载
- 智能资源管理

### 网络优化
- API调用超时控制（10秒）
- 模型加载超时控制（30秒）
- 文件上传超时控制（60秒）

## 维护性提升

### 代码结构清晰
- 单一职责原则：每个类/文件职责明确
- 依赖注入：通过配置管理依赖
- 接口统一：所有数据访问使用相同接口

### 扩展性良好
- 新增功能只需在配置文件中添加
- 支持新的云服务快速集成
- 模块化设计便于功能扩展

## 部署配置优化

### 云函数配置
```javascript
// 在 project.config.js 中统一配置
deployment: {
  functions: {
    include: ['tcb-collections', 'tcb-init', 'model-manager', 'user'],
    exclude: ['node_modules', '*.test.js']
  }
}
```

### 构建配置
```javascript
build: {
  minify: true,
  compress: true,
  exclude: ['*.md', '*.log']
}
```

## 总结

### 架构优化成果
1. **配置统一化**: 所有配置集中管理
2. **服务整合化**: 消除重复服务类
3. **部署简化**: 一键部署流程
4. **错误处理标准化**: 统一的错误处理机制
5. **维护性提升**: 清晰的代码结构和文档

### 技术债务清理
- 移除重复的工具类
- 统一API调用方式
- 简化部署流程
- 完善错误处理

优化后的项目架构更加简洁、可维护，同时保持了良好的扩展性，为后续功能开发奠定了坚实基础。