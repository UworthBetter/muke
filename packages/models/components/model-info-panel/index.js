Component({
  properties: {
    modelInfo: {
      type: Object,
      value: {
        id: '',
        name: '',
        path: '',
        description: '',
        author: '',
        authorAvatar: '',
        tags: [],
        createTime: '',
        fileSize: '',
        license: '',
        previewImage: '',
        details: {
          vertices: 0,
          faces: 0,
          textures: 0,
          animations: 0
        }
      }
    }
  },

  data: {},

  lifetimes: {
    attached: function() {
      logger.debug('Component attached with model info:', this.data.modelInfo);
    }
  },

  methods: {
    // 可以在这里添加交互方法
  }
});