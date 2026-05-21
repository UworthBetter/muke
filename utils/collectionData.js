// 藏品数据管理模块
const collectionData = {
  // 所有藏品数据
  collections: [
    {
      id: 'model-1',
      type: '3d',
      title: '基础3D模型',
      creator: '技术团队',
      image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/1.jpg',
      priceLabel: '特色功能',
      priceValue: '免费体验',
      modelPath: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/models/model.glb',
      description: '这是一个基础的3D模型示例，展示了标准的模型渲染效果',
      author: '技术团队',
      tags: ['基础', '标准'],
      createTime: '2023-01-01',
      fileSize: '1.2MB'
    },
    {
      id: '2',
      type: 'image',
      title: '抽象之舞',
      creator: '艺术家B',
      image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/2.jpg',
      priceLabel: '当前价',
      priceValue: '¥ 1,888',
      description: '抽象艺术与现代数字技术的完美结合',
      author: '艺术家B',
      tags: ['抽象', '现代'],
      createTime: '2023-02-15',
      edition: '限量100份'
    },
    {
      id: '3',
      type: 'image',
      title: '数字雕塑',
      creator: '艺术家C',
      image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/3.jpg',
      priceLabel: '当前价',
      priceValue: '¥ 3,500',
      description: '数字雕塑艺术的经典之作',
      author: '艺术家C',
      tags: ['雕塑', '经典'],
      createTime: '2023-03-20',
      edition: '限量50份'
    },
    {
      id: '4',
      type: 'image',
      title: '海洋之歌',
      creator: '艺术家D',
      image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/4.jpg',
      priceLabel: '当前价',
      priceValue: '¥ 2,200',
      description: '海洋主题的数字艺术作品',
      author: '艺术家D',
      tags: ['海洋', '自然'],
      createTime: '2023-04-10',
      edition: '限量200份'
    },
    {
      id: '5',
      type: 'image',
      title: '未来城市',
      creator: '艺术家E',
      image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/5.jpg',
      priceLabel: '当前价',
      priceValue: '¥ 2,680',
      description: '未来主义城市景观的数字创作',
      author: '艺术家E',
      tags: ['未来', '城市'],
      createTime: '2023-05-05',
      edition: '限量150份'
    },
    {
      id: '6',
      type: 'image',
      title: '机械美学',
      creator: '艺术家F',
      image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/6.jpg',
      priceLabel: '当前价',
      priceValue: '¥ 1,999',
      description: '机械与美学的数字融合',
      author: '艺术家F',
      tags: ['机械', '美学'],
      createTime: '2023-06-12',
      edition: '限量80份'
    },
    {
      id: 'model2',
      type: '3d',
      title: '高级3D模型',
      creator: '开发团队',
      image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/model2-preview.jpg',
      priceLabel: '高级功能',
      priceValue: '专业版 ¥999',
      modelPath: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/models/model2.glb',
      description: '这是一个高级的3D模型，展示了复杂的模型渲染效果',
      author: '开发团队',
      tags: ['高级', '复杂'],
      createTime: '2023-06-15',
      fileSize: '2.5MB'
    },
    {
      id: 'model3',
      type: '3d',
      title: '专业3D模型',
      creator: '专业团队',
      image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/model3-preview.jpg',
      priceLabel: '专业功能',
      priceValue: '企业版 ¥2,999',
      modelPath: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/models/model3.glb',
      description: '这是一个专业的3D模型，展示了企业级的模型渲染效果',
      author: '专业团队',
      tags: ['专业', '企业级'],
      createTime: '2023-07-01',
      fileSize: '3.8MB'
    },
    {
      id: 'model-zhuangyuanlang',
      type: '3d',
      title: '状元郎',
      creator: '文化艺术团队',
      image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/zhuangyuanlang-preview.jpg',
      priceLabel: '特色藏品',
      priceValue: '限量珍藏',
      modelPath: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/models/状元郎.glb',
      description: '状元郎3D模型，展现传统文化中金榜题名的荣耀时刻，精细还原古代科举文化特色',
      author: '文化艺术团队',
      tags: ['传统文化', '科举', '状元', '3D'],
      createTime: '2023-10-18',
      fileSize: '451.7KB'
    },
    {
      id: 'model-sushi',
      type: '3d',
      title: '苏轼',
      creator: '历史人物团队',
      image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/sushi-preview.jpg',
      priceLabel: '文豪系列',
      priceValue: '经典珍藏',
      modelPath: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/models/苏轼.glb',
      description: '苏轼3D模型，重现北宋文豪风采，展现其豁达洒脱的文人气质，感受千年文化魅力',
      author: '历史人物团队',
      tags: ['历史人物', '文豪', '苏轼', '3D'],
      createTime: '2023-10-18',
      fileSize: '409.1KB'
    }
  ],

  // 根据ID获取藏品信息
  getCollectionById(id) {
    return this.collections.find(item => item.id === id) || this.collections[0];
  },

  // 根据类型筛选藏品
  getCollectionsByType(type) {
    return this.collections.filter(item => item.type === type);
  },

  // 获取所有藏品
  getAllCollections() {
    return this.collections;
  },

  // 获取热门藏品（优先显示3D模型，然后其他藏品）
  getHotCollections() {
    // 优先显示3D模型
    const modelCollections = this.collections.filter(item => item.type === '3d');
    // 补充其他类型的藏品，确保总数为6个
    const otherCollections = this.collections.filter(item => item.type !== '3d');
    const combined = [...modelCollections, ...otherCollections];
    return combined.slice(0, 6);
  },

  // 搜索藏品
  searchCollections(keyword) {
    return this.collections.filter(item => 
      item.title.includes(keyword) || 
      item.creator.includes(keyword) ||
      item.tags.some(tag => tag.includes(keyword))
    );
  }
};

module.exports = collectionData;