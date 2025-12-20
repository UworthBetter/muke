/**
 * 极简风格藏品卡片组件
 * 仅保留核心元素：图片、名称、3D标识
 */

Component({
  properties: {
    // 藏品数据
    collection: {
      type: Object,
      value: {}
    }
  },

  methods: {
    /**
     * 卡片点击事件
     */
    onCardTap(e) {
      const { collection } = this.data;
      
      if (collection && collection.id) {
        // 触发父组件事件
        this.triggerEvent('cardtap', {
          collectionId: collection.id,
          collection: collection
        });
      }
    },

    /**
     * 图片加载失败处理
     */
    onImageError(e) {
      const { collection } = this.data;
      console.warn('图片加载失败:', collection?.image);
      
      // 可以在这里设置默认图片
      // 由于小程序组件限制，无法直接修改properties中的collection
      // 这里可以触发事件通知父组件处理
      this.triggerEvent('imageerror', {
        collectionId: collection?.id,
        imageUrl: collection?.image
      });
    }
  }
});