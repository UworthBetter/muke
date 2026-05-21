# 小挑上线规划 — 纯藏品展示版

> 目标：5月30日前提交审核上线
> 原则：砍掉订单/购物车/运营活动，聚焦藏品展示+社区+个人中心

---

## Phase 1：页面精简（Day 1，约2h）

从 app.json 移除以下页面：

| 移除页面 | 原因 |
|---------|------|
| pages/cart/index | 砍掉购物车 |
| pages/my-orders/index | 砍掉订单 |
| pages/points-mall/index | 砍掉积分商城 |
| pages/task-center/index | 砍掉任务中心 |
| pages/invite-friends/index | 砍掉邀请好友 |
| pages/activity-center/index | 砍掉活动中心 |

同步清理：
- 首页 wxml 中所有"立即购买/抢购/领取"按钮 → 删除
- 首页 wxml 中购物车 icon → 删除
- 个人页 wxml 中"我的订单"菜单项 → 删除
- 个人页 wxml 中"积分商城/任务中心"菜单项 → 删除
- 藏品详情页底部购物车栏 → 改为"收藏 + 查看3D模型"两个按钮
- 删除 `utils/cartManager.js` 引用

---

## Phase 2：空壳页面填充（Day 1-2，约4h）

### 2.1 收藏页（my-collections）— 接真实数据
- 调用 unified-api → service: collections, action: getUserFavorites
- 瀑布流展示用户收藏的藏品卡片
- 空状态提示"快去发现喜欢的藏品吧"
- 取消收藏功能（长按或滑动删除）
- 需在 unified-api 云函数中新增 getUserFavorites / removeFavorite 接口

### 2.2 我的藏品（my-nfts）— 接真实数据
- 查询用户已领取/已获得的藏品
- 展示方式同收藏页，但标注"已拥有"
- 如无独立领取流程，可暂合并到收藏页，此页显示"暂无藏品"+引导去收藏

### 2.3 设置页（settings）— 填充真实功能
- 清除缓存（wx.clearStorage）
- 消息通知开关
- 关于/隐私政策/用户协议 跳转
- 退出登录

### 2.4 帮助中心（help-center）— 写静态FAQ
- 什么是数字藏品？
- 如何查看3D模型？
- 如何收藏藏品？
- 如何发布社区帖子？
- 联系客服（留邮箱或微信号）

### 2.5 意见反馈（feedback）— 接云函数
- 表单：反馈类型（功能建议/问题反馈/其他）+ 文本输入 + 图片上传（可选）
- 调用 unified-api → service: community, action: submitFeedback
- 提交成功 toast 提示

### 2.6 关于我们（about）— 填充静态内容
- 项目介绍（年画艺术家·数字藏品平台）
- 版本信息 v1.0.0
- 团队信息
- 用户协议/隐私政策链接

---

## Phase 3：核心页面打磨（Day 2-3，约4h）

### 3.1 首页优化
- Banner 轮播图换成真实藏品海报（6个模型的宣传图）
- Banner 按钮跳转到对应藏品详情
- "热门推荐"区域确保调通 getCollections 的 type=3d 过滤
- 快速导航区：保留"分类/3D/社区/我的"，去掉购物车相关

### 3.2 藏品馆优化
- 确认云端数据加载正常（unified-api → getCollectionsList）
- 搜索功能可用（getById / search）
- 筛选标签（3D模型/数字图像）切换正常
- 藏品卡片点击跳转详情正常

### 3.3 藏品详情页改造
- 删除底部购物车栏
- 新增底部固定栏：左侧"收藏"按钮 + 右侧"查看3D模型"按钮
- 收藏功能调用 unified-api → recordAction (actionType: favorite)
- 3D按钮跳转 packages/models/model-generic-display/index
- 确认文化背景文案完整（状元郎/苏轼/穆桂英/武松/年画门神/年画娃娃各写一段）

### 3.4 3D模型展示页验证
- 确认 xr-frame / Three.js 在 webview 渲染器下正常
- 6个模型逐一测试加载（状元郎/苏轼/穆桂英/武松/年画门神/年画娃娃）
- 加载失败的 fallback 处理（显示2D封面图）

### 3.5 社区页
- 确认发帖功能正常（publish页 → unified-api）
- 预填3-5条种子帖子（配图+文化评论文字）
- 帖子详情页（post-detail）评论功能正常

---

## Phase 4：数据库+云函数（Day 3，约2h）

### 4.1 数据检查
- collections 表：确认6个藏品记录完整（title/creator/description/image/modelPath/type/status=active）
- community 表：插入种子帖子3-5条
- user_favorites 表：确认索引存在（userId + collectionId）

### 4.2 云函数补充
- unified-api 新增接口：
  - collections/getUserFavorites
  - collections/toggleFavorite
  - community/submitFeedback
- 重新部署4个云函数到线上环境

### 4.3 云存储检查
- 确认6个3D模型文件（.glb）已上传到云存储
- 确认藏品封面图已上传
- 确认社区帖子配图已上传

---

## Phase 5：审核提交（Day 4，约1h）

### 5.1 审核前检查
- 所有页面无死链（tabBar页面 + 二级页面跳转正常）
- 无白屏页面（逐一浏览19个保留页面）
- 无console报错
- 隐私政策页面必须真实可访问（微信硬性要求）
- 用户协议页面必须真实可访问

### 5.2 微信后台配置
- 类目选择：文化服务 > 文化艺术品（或数字内容）
- 页面配置：首页设为 pages/index/index
- 服务类目声明

### 5.3 提交审核
- 上传代码
- 填写版本号 v1.0.0
- 填写功能描述
- 提交审核并关注审核结果

---

## 保留页面清单（最终版 13个）

```
pages/index/index          — 首页
pages/art-gallery/index    — 藏品馆
pages/community/index      — 社区
pages/profile/index        — 个人中心
pages/collection-detail    — 藏品详情
pages/favorites/index      — 收藏
pages/my-collections/index — 我的收藏
pages/my-nfts/index        — 我的藏品
pages/publish/index        — 发布帖子
pages/post-detail/index    — 帖子详情
pages/settings/index       — 设置
pages/help-center/index    — 帮助中心
pages/feedback/index       — 意见反馈
pages/about/index          — 关于我们
packages/models/           — 3D模型展示（分包）
```

## 删除页面清单（6个）

```
pages/cart/index           — 购物车
pages/my-orders/index      — 我的订单
pages/points-mall/index    — 积分商城
pages/task-center/index    — 任务中心
pages/invite-friends/index — 邀请好友
pages/activity-center/index— 活动中心
```

## 时间线

| 天数 | 内容 |
|------|------|
| Day 1 (5.21) | Phase 1 页面精简 + Phase 2 空壳页面 |
| Day 2 (5.22) | Phase 3 核心页面打磨 |
| Day 3 (5.23) | Phase 4 数据库+云函数 + 3D验证 |
| Day 4 (5.24) | Phase 5 审核提交（留buffer） |
| 5.24-5.30 | 审核被打回则修，通过则等待上线 |
