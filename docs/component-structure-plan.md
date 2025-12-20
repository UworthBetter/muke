# 组件结构重组计划

## 当前组件结构
```
components/
├── common/                  # 通用组件
│   ├── MinimalCard/
│   ├── PageHeader/
│   ├── SearchBar/
│   └── share-behavior.js
└── login-button/           # 登录按钮
```

## 优化后的组件结构
```
components/
├── ui/                      # UI基础组件
│   ├── button/             # 按钮组件
│   ├── card/               # 卡片组件
│   ├── input/              # 输入框组件
│   ├── image/              # 图片组件
│   ├── loading/            # 加载组件
│   └── toast/              # 提示组件
├── layout/                  # 布局组件
│   ├── header/             # 头部组件
│   ├── navbar/             # 导航栏组件
│   ├── sidebar/            # 侧边栏组件
│   ├── footer/             # 底部组件
│   └── container/          # 容器组件
├── business/                # 业务组件
│   ├── collection-card/    # 藏品卡片
│   ├── model-viewer/       # 模型查看器
│   ├── user-avatar/        # 用户头像
│   ├── search-bar/         # 搜索栏
│   └── share-panel/        # 分享面板
├── form/                    # 表单组件
│   ├── login-form/         # 登录表单
│   ├── upload-form/        # 上传表单
│   └── settings-form/      # 设置表单
└── feedback/                # 反馈组件
    ├── error-boundary/     # 错误边界
    ├── empty-state/        # 空状态
    └── error-state/        # 错误状态
```

## 组件迁移映射

### UI基础组件
| 原组件 | 新位置 | 说明 |
|--------|--------|------|
| - | components/ui/button/ | 新建按钮组件 |
| components/common/MinimalCard/ | components/ui/card/ | 重构为通用卡片组件 |
| - | components/ui/loading/ | 新建加载组件 |
| - | components/ui/toast/ | 新建提示组件 |

### 布局组件
| 原组件 | 新位置 | 说明 |
|--------|--------|------|
| components/common/PageHeader/ | components/layout/header/ | 移动到布局组件 |
| - | components/layout/navbar/ | 新建导航栏组件 |

### 业务组件
| 原组件 | 新位置 | 说明 |
|--------|--------|------|
| components/common/SearchBar/ | components/business/search-bar/ | 移动到业务组件 |
| components/common/share-behavior.js | components/business/share-panel/ | 重构为分享面板 |
| components/login-button/ | components/form/login-form/ | 重构为登录表单 |

## 组件命名规范

### 1. 文件命名
- 使用kebab-case命名
- 组件目录名与组件名保持一致
- 主文件使用index.js

### 2. 组件命名
- 使用PascalCase命名组件
- 前缀说明组件类型：
  - BaseXxx：基础组件
  - XxxCard：卡片组件
  - XxxForm：表单组件
  - XxxModal：弹窗组件

### 3. CSS命名
- 使用BEM命名规范
- 前缀与组件名对应

## 组件开发规范

### 1. 组件结构
```
component-name/
├── index.js          # 组件主文件
├── index.json        # 组件配置
├── index.wxml        # 组件模板
├── index.wxss        # 组件样式
├── index.less        # 预处理器样式（可选）
└── README.md         # 组件文档
```

### 2. 组件属性规范
```javascript
Component({
  properties: {
    // 基础属性
    title: {
      type: String,
      value: ''
    },
    // 状态属性
    loading: {
      type: Boolean,
      value: false
    },
    // 回调属性
    onClick: {
      type: Function,
      value: null
    }
  },
  // ... 其他配置
})
```

### 3. 组件事件规范
- 事件名使用kebab-case
- 自定义事件使用on-前缀
- 提供详细的事件数据

## 实施步骤

### 第一阶段：创建新目录结构
1. 创建组件目录
2. 创建组件模板文件
3. 制定组件开发规范

### 第二阶段：迁移现有组件
1. 按照映射表迁移组件
2. 重构组件代码
3. 更新组件引用

### 第三阶段：新增基础组件
1. 开发常用的UI组件
2. 开发布局组件
3. 开发反馈组件

### 第四阶段：完善文档
1. 编写组件使用文档
2. 创建组件示例
3. 更新开发规范

## 预期收益

1. **可维护性**：组件分类清晰，便于维护
2. **复用性**：基础组件可在多个场景使用
3. **开发效率**：标准化的组件开发流程
4. **一致性**：统一的UI风格和交互规范