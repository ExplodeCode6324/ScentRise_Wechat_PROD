App({
  globalData: {
    searchKeyword: '',
    filterCategoryId: null,
    filterCategoryName: '',
    filterTagId: null,
    filterTagName: ''
  },

  onLaunch() {
    wx.cloud.init({
      env: 'prod-d9g41e98p312d1f01'
    });
  }
});
