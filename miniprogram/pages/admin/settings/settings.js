// pages/admin/settings/settings.js
const app = getApp()

Page({
  data: {
    settings: {
      studioName: 'Hi~燃舞舞',
      phone: '400-123-4567',
      address: '北京市朝阳区xxx街道xxx号',
      businessHours: '09:00 - 21:00'
    }
  },

  onLoad() {
    if (!app.isAdmin()) {
      wx.showToast({ title: '仅管理员可访问', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }
    this.loadSettings()
  },

  async loadSettings() {
    try {
      const settings = await app.request({
        url: '/admin/settings',
        method: 'GET'
      })
      this.setData({ settings })
    } catch (e) {
      // 使用默认数据
    }
  },

  // 切换到学生视角
  switchToStudent() {
    app.switchRole('student')
    wx.reLaunch({ url: '/pages/home/home' })
  },

  // 切换到老师视角
  switchToTeacher() {
    app.switchRole('teacher')
    wx.reLaunch({ url: '/pages/teacher/schedule/schedule' })
  },

  // 退出登录
  logout() {
    wx.showModal({
      title: '提示',
      content: '确定退出登录？',
      success: (res) => {
        if (res.confirm) {
          app.logout()
          wx.reLaunch({ url: '/pages/home/home' })
        }
      }
    })
  }
})
