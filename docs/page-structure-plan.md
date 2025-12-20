# 页面结构重组计划

## 当前页面结构
```
pages/
├── index/                    # 首页
├── art-gallery/             # 艺术画廊
├── profile/                 # 个人中心
├── collection-detail/       # 藏品详情
├── cloud-migration/         # 云迁移
├── invite-friends/          # 邀请好友
└── activity-center/         # 活动中心
```

## 优化后的页面结构
```
pages/
├── home/                    # 首页模块
│   └── index/              # 首页
├── gallery/                 # 藏品展示模块
│   ├── list/               # 藏品列表
│   └── detail/             # 藏品详情
├── user/                    # 用户模块
│   ├── profile/            # 个人中心
│   ├── settings/           # 用户设置
│   └── favorites/          # 收藏列表
├── social/                  # 社交模块
│   ├── invite/             # 邀请好友
│   └── activity/           # 活动中心
└── system/                  # 系统模块
    └── migration/          # 云迁移
```

## 分包结构
```
packages/
├── models/                  # 3D模型分包
│   ├── viewer/             # 模型查看器
│   └── upload/             # 模型上传
├── components/             # 组件分包
│   └── heavy/              # 重型组件
└── admin/                  # 管理功能分包（未来扩展）
    └── dashboard/          # 管理面板
```

## 迁移步骤

### 第一阶段：创建新目录结构
1. 创建新的模块目录
2. 复制现有页面文件到新位置
3. 更新页面内的引用路径

### 第二阶段：更新配置文件
1. 更新 app.json 中的页面路径
2. 更新分包配置
3. 更新导航配置

### 第三阶段：更新引用
1. 更新所有页面间的跳转路径
2. 更新组件引用路径
3. 更新资源文件引用路径

### 第四阶段：清理
1. 删除旧的页面目录
2. 测试所有页面功能
3. 更新文档

## 路径映射表

| 旧路径 | 新路径 | 说明 |
|--------|--------|------|
| pages/index/index | pages/home/index | 首页 |
| pages/art-gallery/index | pages/gallery/list | 藏品列表 |
| pages/collection-detail/index | pages/gallery/detail | 藏品详情 |
| pages/profile/index | pages/user/profile | 个人中心 |
| pages/invite-friends/index | pages/social/invite | 邀请好友 |
| pages/activity-center/index | pages/social/activity | 活动中心 |
| pages/cloud-migration/index | pages/system/migration | 云迁移 |

## 实施建议

1. **渐进式迁移**：建议分阶段进行，每次迁移一个模块
2. **保持兼容**：在迁移过程中保留旧路径，确保功能不中断
3. **测试覆盖**：每个模块迁移后都要进行完整测试
4. **文档更新**：及时更新开发文档和API文档

## 优势

1. **模块化**：按功能模块组织，便于维护和扩展
2. **可读性**：目录结构更清晰，易于理解
3. **团队协作**：不同开发者可以专注于不同模块
4. **分包优化**：更好的代码分包策略，提升加载性能