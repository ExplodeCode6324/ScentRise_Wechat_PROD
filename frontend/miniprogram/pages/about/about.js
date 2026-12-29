const api = require('../../utils/api');

Page({
  data: {
    company: {},
    showQrPopup: false
  },

  onLoad() {
    this.loadCompany();
  },

  async loadCompany() {
    try {
      const company = await api.getCompany();
      this.setData({ company });
    } catch (e) {
      console.error('加载公司信息失败:', e);
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  onCallPhone() {
    const phone = this.data.company.phone;
    if (phone) {
      wx.makePhoneCall({ phoneNumber: phone });
    }
  },

  onShowQr() {
    this.setData({ showQrPopup: true });
  },

  onCloseQrPopup() {
    this.setData({ showQrPopup: false });
  },

  onCopyEmail() {
    const email = this.data.company.email;
    if (email) {
      wx.setClipboardData({
        data: email,
        success: () => wx.showToast({ title: '已复制', icon: 'none' })
      });
    }
  },

  onCopyAddress() {
    const address = this.data.company.address;
    if (address) {
      wx.setClipboardData({
        data: address,
        success: () => wx.showToast({ title: '已复制', icon: 'none' })
      });
    }
  },

  onPreviewLogo() {
    const logo = this.data.company.logo;
    if (logo) {
      wx.previewImage({ urls: [logo], current: logo });
    }
  },

  onPreviewCompanyImage() {
    const img = this.data.company.companyImage;
    if (img) {
      wx.previewImage({ urls: [img], current: img });
    }
  }
});
