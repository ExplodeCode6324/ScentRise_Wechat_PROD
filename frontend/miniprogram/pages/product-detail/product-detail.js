const api = require('../../utils/api');
const app = getApp();

Page({
  data: {
    product: {},
    companyInfo: {},
    images: [],
    seriesTags: [],
    appTags: [],
    showActionSheet: false,
    showQrPopup: false,
    actions: [
      { name: '拨打电话' },
      { name: '查看微信' }
    ]
  },

  onLoad(options) {
    const id = options.id;
    if (!id) {
      wx.showToast({ title: '产品ID缺失', icon: 'none' });
      return;
    }
    this.loadData(id);
  },

  async loadData(id) {
    wx.showLoading({ title: '加载中' });
    try {
      const [product, companyInfo] = await Promise.all([
        api.getProduct(id),
        api.getCompany()
      ]);

      if (!product || !product.productName) {
        wx.showToast({ title: '产品不存在', icon: 'none' });
        wx.hideLoading();
        return;
      }

      // 整理图片列表
      const productImages = product.productImages || [];
      let images = productImages.length
        ? productImages.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
        : (product.productImage ? [{ imageUrl: product.productImage }] : []);

      this.setData({
        product,
        companyInfo,
        images,
        seriesTags: (product.tags || []).filter(t => t.category === '产品系列'),
        appTags: (product.tags || []).filter(t => t.category !== '产品系列')
      });
      wx.hideLoading();

      // 动态设导航栏标题
      if (product.productName) {
        wx.setNavigationBarTitle({ title: product.productName });
      }
    } catch (e) {
      wx.hideLoading();
      console.error('加载产品详情失败:', e);
      wx.showToast({ title: '加载失败，请返回重试', icon: 'none' });
    }
  },

  onPreviewImage(e) {
    const url = e.currentTarget.dataset.url;
    const urls = this.data.images.map(i => i.imageUrl).filter(Boolean);
    if (urls.length) {
      wx.previewImage({ current: url || urls[0], urls });
    }
  },

  onTagTap(e) {
    const { name } = e.currentTarget.dataset;
    // 从 tags 中找到对应 tag_id
    const allTags = [...this.data.seriesTags, ...this.data.appTags];
    const tag = allTags.find(t => t.name === name);
    if (tag) {
      app.globalData.filterTagId = tag.id;
      app.globalData.filterTagName = name;
      app.globalData.searchKeyword = '';
      app.globalData.filterCategoryId = null;
      app.globalData.filterCategoryName = '';
      wx.switchTab({ url: '/pages/products/products' });
    }
  },

  onConsult() {
    this.setData({ showActionSheet: true });
  },

  onCloseActionSheet() {
    this.setData({ showActionSheet: false });
  },

  onSelectAction(e) {
    const { index } = e.detail;
    this.setData({ showActionSheet: false });

    if (index === 0) {
      const phone = this.data.companyInfo.phone;
      if (phone) {
        wx.makePhoneCall({ phoneNumber: phone });
      } else {
        wx.showToast({ title: '暂无联系电话', icon: 'none' });
      }
    } else if (index === 1) {
      this.setData({ showQrPopup: true });
    }
  },

  onCloseQrPopup() {
    this.setData({ showQrPopup: false });
  },

  onShareAppMessage() {
    return {
      title: this.data.product.productName || 'ScentRise 产品',
      path: `/pages/product-detail/product-detail?id=${this.data.product.id}`,
      imageUrl: this.data.product.productImage || ''
    };
  }
});
