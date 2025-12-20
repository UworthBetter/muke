# 现代国潮UI设计规范

## 设计理念

融合传统文化元素与现代设计语言，创造既有深厚文化底蕴又时尚现代的数字藏品展示体验。

## 色彩系统

### 主色调
```css
/* 现代国潮主色彩 */
--china-red: #C00000;        /* 中国红 - 热情、吉祥 */
--porcelain-blue: #0047AB;   /* 青花蓝 - 典雅、宁静 */
--imperial-gold: #D4AF37;    /* 帝王金 - 尊贵、辉煌 */
--jade-green: #00A86B;       /* 翡翠绿 - 生机、珍贵 */

/* 辅助色彩 */
--lotus-pink: #E8B4B8;       /* 荷花粉 - 柔美、雅致 */
--bamboo-green: #4A7C59;     /* 竹青色 - 清新、坚韧 */
--ink-black: #2C3E50;        /* 墨黑色 - 深沉、稳重 */
--paper-white: #F8F9FA;      /* 宣纸白 - 纯净、自然 */
```

### 渐变色系
```css
/* 现代国潮渐变色 */
--gradient-primary: linear-gradient(135deg, #C00000 0%, #FF6B6B 100%);
--gradient-secondary: linear-gradient(135deg, #0047AB 0%, #4A90E2 100%);
--gradient-gold: linear-gradient(135deg, #D4AF37 0%, #F4E4BC 100%);
--gradient-jade: linear-gradient(135deg, #00A86B 0%, #4FD0B0 100%);

/* 玻璃拟态背景 */
--glass-background: rgba(255, 255, 255, 0.25);
--glass-border: rgba(255, 255, 255, 0.18);
```

## 字体系统

### 中文字体优先级
```css
/* 现代中文字体栈 */
--font-family-chinese: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "WenQuanYi Micro Hei", sans-serif;
--font-family-traditional: "STKaiti", "KaiTi", "楷体", serif;
--font-family-modern: "SF Pro Display", "Helvetica Neue", Arial, sans-serif;
```

### 字号层次
```css
/* 字号规范 */
--text-xs: 20rpx;    /* 辅助信息 */
--text-sm: 24rpx;    /* 次要内容 */
--text-base: 28rpx;  /* 正文内容 */
--text-lg: 32rpx;    /* 小标题 */
--text-xl: 36rpx;    /* 大标题 */
--text-2xl: 42rpx;   /* 主标题 */
--text-3xl: 48rpx;   /* 特大标题 */
```

## 圆角规范

```css
/* 统一圆角系统 */
--radius-sm: 8rpx;   /* 小组件 */
--radius-base: 12rpx; /* 常规组件 */
--radius-lg: 16rpx;  /* 卡片 */
--radius-xl: 24rpx;  /* 大容器 */
--radius-full: 50%;  /* 圆形 */
```

## 阴影系统

```css
/* 现代国潮阴影 */
--shadow-sm: 0 2rpx 8rpx rgba(0, 0, 0, 0.06);
--shadow-base: 0 4rpx 16rpx rgba(0, 0, 0, 0.08);
--shadow-lg: 0 8rpx 32rpx rgba(0, 0, 0, 0.12);
--shadow-xl: 0 16rpx 64rpx rgba(0, 0, 0, 0.16);

/* 彩色阴影 */
--shadow-red: 0 8rpx 32rpx rgba(192, 0, 0, 0.25);
--shadow-blue: 0 8rpx 32rpx rgba(0, 71, 171, 0.25);
--shadow-gold: 0 8rpx 32rpx rgba(212, 175, 55, 0.25);
```

## 间距系统

```css
/* 统一间距 */
--spacing-1: 8rpx;
--spacing-2: 16rpx;
--spacing-3: 24rpx;
--spacing-4: 32rpx;
--spacing-5: 40rpx;
--spacing-6: 48rpx;
--spacing-8: 64rpx;
--spacing-10: 80rpx;
--spacing-12: 96rpx;
```

## 动画规范

### 缓动函数
```css
/* 标准缓动 */
--ease-out-quad: cubic-bezier(0.25, 0.46, 0.45, 0.94);
--ease-out-cubic: cubic-bezier(0.215, 0.61, 0.355, 1);
--ease-in-out-cubic: cubic-bezier(0.645, 0.045, 0.355, 1);
```

### 动画时长
```css
/* 动画时长 */
--duration-fast: 200ms;      /* 快速反馈 */
--duration-base: 300ms;     /* 标准过渡 */
--duration-slow: 500ms;     /* 复杂动画 */
--duration-page: 800ms;     /* 页面切换 */
```

## 传统纹样现代化

### 几何化传统纹样
- **回纹**: 简化为连续的L形几何图案
- **云纹**: 抽象为流动的曲线组合
- **如意纹**: 现代化为简洁的S形曲线
- **莲花纹**: 几何化的花瓣造型

### 使用原则
1. **简化**: 将复杂传统纹样简化为几何图形
2. **统一**: 保持线条粗细和间距一致
3. **适量**: 作为点缀元素，不过度使用
4. **现代**: 与现代设计元素和谐共存

## 组件设计规范

### 玻璃拟态效果
```css
.glass-effect {
  background: var(--glass-background);
  backdrop-filter: blur(20rpx);
  border: 1rpx solid var(--glass-border);
  box-shadow: var(--shadow-lg);
}
```

### 渐变按钮
```css
.gradient-button {
  background: var(--gradient-primary);
  border: none;
  border-radius: var(--radius-base);
  color: white;
  font-weight: 500;
  transition: all var(--duration-base) var(--ease-out-cubic);
}

.gradient-button:hover {
  transform: translateY(-2rpx);
  box-shadow: var(--shadow-red);
}
```

### 信息卡片
```css
.info-card {
  background: white;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-base);
  padding: var(--spacing-4);
  position: relative;
  overflow: hidden;
}

.info-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 6rpx;
  background: var(--gradient-primary);
}
```

## 布局系统

### 网格系统
```css
.container {
  max-width: 750rpx;
  margin: 0 auto;
  padding: 0 var(--spacing-4);
}

.grid {
  display: grid;
  gap: var(--spacing-4);
}

.grid-2 { grid-template-columns: repeat(2, 1fr); }
.grid-3 { grid-template-columns: repeat(3, 1fr); }
.grid-4 { grid-template-columns: repeat(4, 1fr); }
```

### Flexbox布局
```css
.flex { display: flex; }
.flex-col { flex-direction: column; }
.flex-wrap { flex-wrap: wrap; }

.justify-center { justify-content: center; }
.justify-between { justify-content: space-between; }
.items-center { align-items: center; }
.items-start { align-items: flex-start; }
```

## 响应式设计

### 断点设置
```css
/* 小程序屏幕适配 */
@media (max-width: 375px) {
  :root {
    --text-base: 26rpx;
    --spacing-4: 28rpx;
  }
}

@media (min-width: 414px) {
  :root {
    --text-base: 30rpx;
    --spacing-4: 36rpx;
  }
}
```

## 可访问性

### 颜色对比度
- 文字与背景对比度至少为 4.5:1
- 重要元素对比度至少为 7:1
- 不仅依赖颜色传达信息

### 触摸目标
- 最小触摸区域: 88rpx × 88rpx
- 按钮间距: 至少 16rpx
- 避免误触的设计

## 品牌应用

### 应用场景
1. **数字藏品展示**: 体现文化价值和现代审美
2. **用户交互界面**: 简洁优雅，操作直观
3. **品牌宣传材料**: 彰显文化自信和创新精神

### 使用禁忌
- 避免过度装饰，保持界面简洁
- 不要为了传统而牺牲用户体验
- 保持色彩使用的克制和平衡
- 确保传统元素的现代化处理

## 更新维护

### 版本控制
- v1.0: 基础色彩、字体、间距系统
- v1.1: 增加动画和交互规范
- v1.2: 完善响应式和可访问性

### 维护原则
- 保持系统的一致性和完整性
- 定期评估和优化设计效果
- 收集用户反馈，持续改进
- 与技术发展保持同步