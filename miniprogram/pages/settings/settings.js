// pages/settings/settings.js
const app = getApp()

Page({
  data: {
    notificationEnabled: true,
    cacheSize: '0 KB'
  },

  onLoad() {
    this.loadSettings()
    this.calculateCacheSize()
  },

  loadSettings() {
    const notificationEnabled = wx.getStorageSync('notificationEnabled')
    this.setData({
      notificationEnabled: notificationEnabled !== false
    })
  },

  toggleNotification(e) {
    const enabled = e.detail.value
    this.setData({ notificationEnabled: enabled })
    wx.setStorageSync('notificationEnabled', enabled)
    wx.showToast({ title: enabled ? '已开启通知' : '已关闭通知', icon: 'success' })
  },

  calculateCacheSize() {
    try {
      const res = wx.getStorageInfoSync()
      const sizeKB = res.currentSize
      let sizeStr
      if (sizeKB >= 1024) {
        sizeStr = (sizeKB / 1024).toFixed(1) + ' MB'
      } else {
        sizeStr = sizeKB + ' KB'
      }
      this.setData({ cacheSize: sizeStr })
    } catch (e) {
      this.setData({ cacheSize: '未知' })
    }
  },

  clearCache() {
    wx.showModal({
      title: '清除缓存',
      content: '确定清除所有缓存数据？（不会清除登录状态）',
      success: (res) => {
        if (res.confirm) {
          // 保留登录相关数据
          const openid = wx.getStorageSync('openid')
          const userInfo = wx.getStorageSync('userInfo')
          const userRole = wx.getStorageSync('userRole')

          wx.clearStorageSync()

          // 恢复登录数据
          if (openid) wx.setStorageSync('openid', openid)
          if (userInfo) wx.setStorageSync('userInfo', userInfo)
          if (userRole) wx.setStorageSync('userRole', userRole)

          this.calculateCacheSize()
          wx.showToast({ title: '缓存已清除', icon: 'success' })
        }
      }
    })
  },

  showAbout() {
    wx.showModal({
      title: '关于 Hi~燃舞舞',
      content: '版本：1.0.0\n一款专为舞蹈爱好者打造的约课平台\n\n提供课程浏览、在线预约、课时管理等功能',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  showPrivacy() {
    wx.showModal({
      title: '隐私政策',
      content: '我们重视您的隐私保护。本小程序仅收集必要的用户信息（微信昵称、头像）用于提供服务，不会将您的个人信息分享给第三方。',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  contactService() {
    wx.showModal({
      title: '联系客服',
      content: '如有问题，请联系舞蹈室前台\n电话：400-XXX-XXXX',
      showCancel: false,
      confirmText: '知道了'
    })
  }
})
