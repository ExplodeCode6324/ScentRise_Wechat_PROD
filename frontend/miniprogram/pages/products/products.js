const api = require('../../utils/api');
const app = getApp();

Page({
  data: {
    keyword: '',
    categoryId: null,
    tagId: null,
    categories: [],
    products: [],
    page: 1,
    hasMore: true,
    loading: false
  },

  onShow() {
    if (!this.data.categories.length) {
      this.loadCategories();
    }

    const gd = app.globalData;
    let needReload = false;
    const updates = {};

    if (gd.searchKeyword) {
      updates.keyword = gd.searchKeyword;
      updates.categoryId = null;
      updates.tagId = null;
      gd.searchKeyword = '';
      needReload = true;
    } else if (gd.filterCategoryId !== null && gd.filterCategoryId !== undefined) {
      updates.categoryId = gd.filterCategoryId;
      updates.keyword = '';
      updates.tagId = null;
      gd.filterCategoryId = null;
      gd.filterCategoryName = '';
      needReload = true;
    } else if (gd.filterTagId !== null && gd.filterTagId !== undefined) {
      updates.tagId = gd.filterTagId;
      updates.keyword = '';
      updates.categoryId = null;
      gd.filterTagId = null;
      gd.filterTagName = '';
      needReload = true;
    }

    if (needReload) {
      updates.page = 1;
      updates.hasMore = true;
      updates.products = [];
      this.setData(updates);
      this.loadProducts();
    } else if (!this.data.products.length && !this.data.loading) {
      this.loadProducts();
    }
  },

  async loadCategories() {
    try {
      const categories = await api.getCategories();
      this.setData({
        categories: [
          { id: null, name: '全部' },
          ...(categories || [])
        ]
      });
    } catch (e) {
      console.error('加载分类失败:', e);
    }
  },

  async loadProducts() {
    if (this.data.loading || !this.data.hasMore) return;
    this.setData({ loading: true });

    try {
      const res = await api.getProducts({
        keyword: this.data.keyword,
        category_id: this.data.categoryId,
        tag_id: this.data.tagId,
        page: this.data.page,
        page_size: 20
      });

      const list = res && res.list ? res.list : [];
      const products = this.data.page === 1
        ? list
        : [...this.data.products, ...list];

      this.setData({
        products,
        page: this.data.page + 1,
        hasMore: list.length >= 20,
        loading: false
      });
    } catch (e) {
      console.error('加载产品失败:', e);
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败，请下拉重试', icon: 'none' });
    }
  },

  onSearch(e) {
    this.setData({
      keyword: e.detail,
      tagId: null,
      page: 1,
      hasMore: true,
      products: []
    });
    this.loadProducts();
  },

  onClearSearch() {
    this.setData({
      keyword: '',
      tagId: null,
      page: 1,
      hasMore: true,
      products: []
    });
    this.loadProducts();
  },

  onCategoryChange(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({
      categoryId: id,
      tagId: null,
      keyword: '',
      page: 1,
      hasMore: true,
      products: []
    });
    this.loadProducts();
  },

  onLoadMore() {
    this.loadProducts();
  },

  onProductTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: `/pages/product-detail/product-detail?id=${id}` });
  },

  onPullDownRefresh() {
    this.setData({ page: 1, hasMore: true, products: [] });
    Promise.all([
      this.loadCategories(),
      this.loadProducts()
    ]).then(() => wx.stopPullDownRefresh());
  }
});
