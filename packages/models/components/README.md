# XR-Frame 3D模型展示组件库

该组件库提供了一套完整的XR-Frame 3D模型展示解决方案，包含模型渲染、尺寸管理等功能组件，旨在简化3D模型在微信小程序中的展示和管理。

## 组件列表

### 1. xr-model-viewer (核心模型渲染组件)
用于渲染3D模型的核心组件，内置环境贴图、光照和抗锯齿等优化功能。

#### 属性 (Properties)
| 属性名 | 类型 | 默认值 | 描述 |
|--------|------|--------|------|
| modelPath | String | '/assets/model.glb' | 模型文件路径 |
| scale | String | '1.5 1.5 1.5' | 模型缩放比例 (x y z) |
| cameraPosition | String | '0 0 3' | 相机位置 (x y z) |
| fov | Number | 75 | 相机视野角度 |

#### 事件 (Events)
| 事件名 | 描述 |
|--------|------|
| ready | 模型场景准备就绪时触发 |
| progress | 模型加载进度更新时触发 |
| loaded | 模型加载完成时触发 |
| error | 模型加载出错时触发 |
| tick | 每一帧渲染时触发 |

#### 使用示例
```xml
<xr-model-viewer
  model-path="/assets/my-model.glb"
  scale="2 2 2"
  camera-position="0 1 5"
  fov="60"
  bind:ready="onModelReady"
  bind:loaded="onModelLoaded">
</xr-model-viewer>
```

### 2. scene-size-manager (场景尺寸管理组件)
用于计算和管理XR-Frame场景的尺寸，适配不同设备屏幕。

#### 属性 (Properties)
| 属性名 | 类型 | 默认值 | 描述 |
|--------|------|--------|------|
| heightScale | Number | 0.75 | 高度缩放比例 |
| dpiScale | Number | 1 | DPI缩放比例 |

#### 方法 (Methods)
| 方法名 | 描述 |
|--------|------|
| calculateSize() | 计算并返回场景尺寸信息 |
| getSize() | 获取当前场景尺寸信息 |

#### 使用示例
```javascript
// 在页面或组件中引用
const sceneSizeManager = this.selectComponent('#scene-size-manager');
const size = sceneSizeManager.calculateSize();
console.log(size.width, size.height);
```

### 3. xr-model-display (高级模型展示组件)
集成了模型渲染和尺寸管理功能的高级组件，提供开箱即用的模型展示解决方案。

#### 属性 (Properties)
| 属性名 | 类型 | 默认值 | 描述 |
|--------|------|--------|------|
| title | String | '3D模型展示' | 展示标题 |
| intro | String | '' | 简介信息 |
| hint | String | '' | 提示信息 |
| modelPath | String | '/assets/model.glb' | 模型文件路径 |
| scale | String | '1.5 1.5 1.5' | 模型缩放比例 |
| cameraPosition | String | '0 0 3' | 相机位置 |
| fov | Number | 75 | 相机视野角度 |

#### 事件 (Events)
| 事件名 | 描述 |
|--------|------|
| ready | 模型场景准备就绪时触发 |
| progress | 模型加载进度更新时触发 |
| loaded | 模型加载完成时触发 |
| error | 模型加载出错时触发 |
| tick | 每一帧渲染时触发 |

#### 使用示例
```xml
<xr-model-display
  title="我的3D模型"
  intro="这是一个精美的3D模型展示"
  model-path="/assets/my-model.glb"
  scale="2 2 2"
  bind:ready="onModelReady"
  bind:loaded="onModelLoaded">
</xr-model-display>
```

### 4. model-loader (模型加载管理组件)
用于管理模型加载过程的组件，提供加载状态显示、错误处理和重试功能。

#### 属性 (Properties)
| 属性名 | 类型 | 默认值 | 描述 |
|--------|------|--------|------|
| modelPath | String | '/assets/model.glb' | 模型文件路径 |
| autoLoad | Boolean | true | 是否自动开始加载模型 |

#### 事件 (Events)
| 事件名 | 描述 |
|--------|------|
| loading | 开始加载模型时触发 |
| progress | 加载进度更新时触发 |
| loaded | 模型加载完成时触发 |
| error | 模型加载出错时触发 |
| reload | 用户点击重试时触发 |

#### 方法 (Methods)
| 方法名 | 描述 |
|--------|------|
| startLoading() | 开始加载模型 |
| reset() | 重置加载状态 |
| onLoadProgress(progress) | 更新加载进度 |
| onLoadSuccess() | 标记加载成功 |
| onLoadError(error) | 标记加载失败 |

#### 使用示例
```xml
<model-loader
  model-path="/assets/my-model.glb"
  auto-load="{{false}}"
  bind:loaded="onModelLoaded"
  bind:error="onModelError">
  <!-- 模型加载成功后显示的内容 -->
  <view>模型加载成功！</view>
</model-loader>
```

## 使用方法

### 1. 在页面中引入组件
在需要使用组件的页面的JSON配置文件中添加组件引用：

```json
{
  "usingComponents": {
    "xr-model-display": "/packages/models/components/xr-model-display/index",
    "xr-model-viewer": "/packages/models/components/xr-model-viewer/index",
    "scene-size-manager": "/packages/models/components/scene-size-manager/index",
    "model-loader": "/packages/models/components/model-loader/index"
  }
}
```

### 2. 在WXML中使用组件
```xml
<!-- 使用高级展示组件 -->
<xr-model-display
  title="示例模型"
  model-path="/assets/example.glb">
</xr-model-display>

<!-- 或者使用核心渲染组件 -->
<xr-model-viewer
  model-path="/assets/example.glb"
  bind:ready="onModelReady">
</xr-model-viewer>

<!-- 使用模型加载管理组件 -->
<model-loader
  model-path="/assets/example.glb"
  bind:loaded="onModelLoaded">
  <xr-model-viewer
    model-path="/assets/example.glb">
  </xr-model-viewer>
</model-loader>
```

### 3. 在页面JS中处理事件
```javascript
Page({
  onModelReady(e) {
    console.log('模型已准备就绪', e.detail);
  },
  
  onModelLoaded(e) {
    console.log('模型加载完成', e.detail);
  },
  
  onModelError(e) {
    console.log('模型加载出错', e.detail);
  }
});
```

## 优化特性

所有组件都内置了以下优化特性：

1. **环境贴图**: 使用官方环境贴图提供真实光照效果
2. **FXAA抗锯齿**: 内置FXAA后处理效果，提升渲染质量
3. **硬件加速**: 应用CSS硬件加速属性，提升渲染性能
4. **响应式布局**: 自动适配不同设备屏幕尺寸
5. **光照设置**: 预设合理的环境光和方向光参数
6. **相机配置**: 优化的相机参数，确保模型完美展示

## 注意事项

1. 确保模型文件路径正确
2. 模型文件格式应为glTF或glb
3. 组件需要在支持XR-Frame的环境中运行
4. 建议根据具体模型调整scale和cameraPosition参数以获得最佳展示效果