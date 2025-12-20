# 藏品预览图配置指南

本文档介绍如何配置collectionId加载相关帖子预览图的功能。

## 功能概述

当社区帖子中没有提供图片URL但包含collectionId时，系统会自动根据collectionId从以下位置加载对应的预览图：

1. 云存储 `assets/collections/` 文件夹中的专用预览图
2. 云存储 `assets/community_preview/` 文件夹中的预览图（兼容旧数据）
3. 特殊情况下的预览图路径
4. 默认预览图（兜底）

## 云存储路径规则

### assets/collections 文件夹

```
assets/collections/
├── collectionId1-preview.jpg
├── collectionId2-preview.jpg
├── nianhuamenshen-preview.jpg
├── nianhuawawa-preview.jpg
└── ...
```

文件命名规则：`{collectionId}-preview.jpg`

### assets/community_preview 文件夹

```
assets/community_preview/
├── nianhuamenshen.jpg
├── nianhuawawa.jpg
├── collectionId1.jpg
├── collectionId1-preview.jpg
└── ...
```

文件命名规则：
- `{collectionId}.jpg`
- `{collectionId}-preview.jpg`

## 代码实现

### 1. 配置文件更新

在 `config/cloudResources.js` 中添加了：

```javascript
/**
 * 根据collectionId从云存储获取预览图
 * @param {string} collectionId 藏品ID
 * @returns {string} 云存储预览图路径
 */
function getCloudCollectionPreviewUrl(collectionId) {
  // 基础云存储路径
  const cloudBasePath = `cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections`;
  
  // 根据collectionId构建云存储路径
  const fileName = `${collectionId}-preview.jpg`;
  const cloudPath = `${cloudBasePath}/${fileName}`;
  
  console.log(`构建的云存储路径: ${cloudPath}`);
  return cloudPath;
}
```

### 2. 辅助工具函数

创建了 `utils/collectionHelper.js`，提供以下功能：

- `getCloudStoragePath(collectionId)`: 根据collectionId生成云存储路径
- `generatePreviewPaths(collectionId)`: 生成预览图的多个可能路径
- `getSpecialCasePaths(collectionId)`: 获取特殊情况的预览图路径
- `batchGetPreviewPaths(collectionIds)`: 批量获取多个collectionId的预览图路径
- `isValidCollectionId(collectionId)`: 检查collectionId是否为已知的有效ID

### 3. 社区页面更新

在 `pages/community/index.js` 中更新了预览图加载逻辑：

1. 引入辅助工具
2. 使用 `collectionHelper.generatePreviewPaths()` 生成多个可能的预览图路径
3. 按优先级尝试获取预览图
4. 提供完整的错误处理和降级方案

## 使用方法

### 1. 上传预览图

将预览图上传到云存储的 `assets/collections/` 文件夹，文件名格式为 `{collectionId}-preview.jpg`。

### 2. 在帖子中使用

在帖子数据中包含 `collectionId` 字段：

```javascript
{
  id: 'post-1',
  collectionId: 'nianhuamenshen',
  title: '年画门神预览',
  content: '...'
}
```

系统会自动根据 `collectionId` 加载对应的预览图。

### 3. 特殊情况处理

系统已内置对以下特殊collectionId的处理：

- `nianhuamenshen`: 年画门神
- `nianhuawawa`: 年画娃娃
- `zhuangyuanlang`: 状元郎
- `sushi`: 苏轼

## 云函数支持

创建了 `cloudfunctions/collection-preview/` 云函数，提供：

- `getCollectionPreview`: 获取藏品预览图
- `updatePostPreview`: 更新帖子预览图

## 错误处理

系统提供了完整的错误处理和降级方案：

1. 尝试从云存储 `assets/collections/` 获取预览图
2. 尝试从云存储 `assets/community_preview/` 获取预览图
3. 尝试特殊情况的预览图路径
4. 使用默认预览图

## 调试

系统在关键步骤添加了详细的日志输出，便于调试：

```
为collectionId nianhuamenshen 生成的预览图路径: [...]
成功获取预览图: nianhuamenshen => https://...
路径无效，尝试下一个: cloud://...
```

## 最佳实践

1. **统一命名规范**: 所有预览图文件使用 `{collectionId}-preview.jpg` 格式
2. **多路径支持**: 同时支持 `assets/collections/` 和 `assets/community_preview/` 两个文件夹
3. **完整的错误处理**: 提供多级降级方案，确保始终有预览图显示
4. **详细日志记录**: 添加必要的日志，便于问题排查
5. **批量处理**: 支持批量获取多个collectionId的预览图路径