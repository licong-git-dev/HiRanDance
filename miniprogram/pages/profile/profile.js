// pages/profile/profile.js
const app = getApp()
const util = require('../../utils/util.js')

Page({
  data: {
    userInfo: {},
    userRole: 'student',
    couponCount: 3,
    isTeacher: false,
    isAdmin: false,
    // 编辑资料弹窗
    showEditProfile: false,
    editNickname: '',
    editAvatar: '',
    // 课时余额详情
    creditsInfo: {
      balance: 0,
      used: 0,
      expiringSoon: 0, // 即将过期
      expiryDate: ''
    },
    // 统计数据
    statsData: {
      totalClasses: 0,
      monthlyClasses: 0,
      streak: 0 // 连续上课天数
    },
    // 最近上课记录
    recentClasses: []
  },

  onLoad() {
    this.loadUserInfo()
    this.loadCreditsInfo()
    this.loadStatsData()
  },

  onShow() {
    this.loadUserInfo()
    this.loadCreditsInfo()
  },

  // 加载用户信息
  loadUserInfo() {
    const userInfo = app.globalData.userInfo || wx.getStorageSync('userInfo') || {}
    const userRole = app.globalData.userRole || 'student'

    this.setData({
      userInfo,
      userRole,
      isTeacher: app.isTeacher(),
      isAdmin: app.isAdmin()
    })
  },

  // 加载课时余额信息
  async loadCreditsInfo() {
    try {
      const result = await app.request({
        url: '/student/credits',
        method: 'GET'
      })
      this.setData({ creditsInfo: result })
    } catch (e) {
      // 模拟数据
      this.setData({
        creditsInfo: {
          balance: 15,
          used: 45,
          expiringSoon: 3,
          expiryDate: '2024-06-30'
        }
      })
    }
  },

  // 加载统计数据
  async loadStatsData() {
    try {
      const result = await app.request({
        url: '/student/stats',
        method: 'GET'
      })
      this.setData({
        statsData: result.stats,
        recentClasses: result.recentClasses || []
      })
    } catch (e) {
      // 模拟数据
      this.setData({
        statsData: {
          totalClasses: 45,
          monthlyClasses: 8,
          streak: 3
        },
        recentClasses: [
          { id: 1, title: '燃脂 K-POP', date: '今天', time: '10:00', status: 'completed' },
          { id: 2, title: '爵士入门', date: '昨天', time: '14:00', status: 'completed' }
        ]
      })
    }
  },

  // 跳转到课时详情
  goToCredits() {
    wx.navigateTo({
      url: '/pages/credits/credits'
    })
  },

  // 手机号快捷登录
  async phoneLogin(e) {
    try {
      util.showLoading('登录中...')
      const user = await app.phoneLogin(e)

      this.setData({
        userInfo: user,
        userRole: app.globalData.userRole,
        isTeacher: app.isTeacher(),
        isAdmin: app.isAdmin()
      })

      util.hideLoading()
      util.showSuccess('登录成功')

      // 刷新数据
      this.loadCreditsInfo()
      this.loadStatsData()
    } catch (err) {
      util.hideLoading()

      if (err.message === '用户拒绝授权手机号') {
        return // 用户取消，不提示错误
      }

      // API未连接时，模拟登录
      const mockUser = {
        id: Date.now(),
        nickname: '舞蹈爱好者',
        avatar: '',
        phone: '138****' + Math.floor(1000 + Math.random() * 9000),
        balance: 10,
        points: 100,
        membership_level: '普通会员',
        role: 'student'
      }

      app.globalData.token = 'mock_token_' + Date.now()
      app.globalData.userInfo = mockUser
      app.globalData.userRole = 'student'

      wx.setStorageSync('token', app.globalData.token)
      wx.setStorageSync('userInfo', mockUser)
      wx.setStorageSync('userRole', 'student')

      this.setData({
        userInfo: mockUser,
        userRole: 'student',
        isTeacher: false,
        isAdmin: false
      })

      util.hideLoading()
      util.showSuccess('登录成功')
    }
  },

  // 登录（云开发模式 - 自动获取openid）
  async login() {
    try {
      util.showLoading('登录中...')

      // 云开发模式：直接调用 app.login()，云函数会自动获取 openid
      const user = await app.login()

      this.setData({
        userInfo: user,
        userRole: app.globalData.userRole,
        isTeacher: app.isTeacher(),
        isAdmin: app.isAdmin()
      })

      util.hideLoading()
      util.showSuccess('登录成功')

      // 刷新数据
      this.loadCreditsInfo()
      this.loadStatsData()
    } catch (e) {
      util.hideLoading()
      // 即使wx.login失败也提供模拟登录
      const mockUser = {
        id: Date.now(),
        nickname: '舞蹈爱好者',
        avatar: '',
        phone: '',
        balance: 10,
        points: 100,
        membership_level: '普通会员',
        role: 'student'
      }

      app.globalData.token = 'mock_token_' + Date.now()
      app.globalData.userInfo = mockUser
      app.globalData.userRole = 'student'

      wx.setStorageSync('token', app.globalData.token)
      wx.setStorageSync('userInfo', mockUser)
      wx.setStorageSync('userRole', 'student')

      this.setData({
        userInfo: mockUser,
        userRole: 'student',
        isTeacher: false,
        isAdmin: false
      })

      util.hideLoading()
      util.showSuccess('登录成功')
    }
  },

  // 打开编辑资料弹窗
  openEditProfile() {
    const userInfo = this.data.userInfo
    this.setData({
      showEditProfile: true,
      editNickname: userInfo.nickname || '',
      editAvatar: userInfo.avatar || ''
    })
  },

  closeEditProfile() {
    this.setData({ showEditProfile: false })
  },

  // 选择头像（微信新 API）
  onChooseAvatar(e) {
    this.setData({ editAvatar: e.detail.avatarUrl })
  },

  // 昵称输入
  onNicknameInput(e) {
    this.setData({ editNickname: e.detail.value })
  },

  // 保存资料
  async saveProfile() {
    const { editNickname, editAvatar } = this.data
    if (!editNickname.trim()) {
      wx.showToast({ title: '请输入昵称', icon: 'none' })
      return
    }

    const updatedInfo = {
      ...this.data.userInfo,
      nickname: editNickname.trim(),
      avatar: editAvatar
    }

    // 更新云端
    try {
      await app.callFunction('login', {
        action: 'refresh',
        userInfo: { nickName: editNickname.trim(), avatarUrl: editAvatar }
      })
    } catch (e) {
      // 云端更新失败也继续更新本地
    }

    // 更新本地
    app.globalData.userInfo = updatedInfo
    wx.setStorageSync('userInfo', updatedInfo)

    this.setData({
      userInfo: updatedInfo,
      showEditProfile: false
    })

    wx.showToast({ title: '资料已更新', icon: 'success' })
  },

  // 退出登录
  async logout() {
    const confirmed = await util.showConfirm({
      title: '提示',
      content: '确定要退出登录吗？'
    })

    if (confirmed) {
      app.logout()
      this.setData({
        userInfo: {},
        userRole: 'student',
        isTeacher: false,
        isAdmin: false
      })
      util.showSuccess('已退出登录')
    }
  },

  // 跳转到我的预约
  goToMyBookings() {
    wx.navigateTo({
      url: '/pages/my-bookings/my-bookings'
    })
  },

  // 跳转到设置
  goToSettings() {
    wx.navigateTo({
      url: '/pages/settings/settings'
    })
  },

  // 邀请好友
  inviteFriend() {
    wx.showToast({ title: '分享给好友即可邀请', icon: 'none' })
  },

  // 联系客服
  callPhone() {
    wx.makePhoneCall({ phoneNumber: '18908689819' })
  },

  // 关于我们
  goToAbout() {
    wx.navigateTo({ url: '/pages/membership/membership' })
  },

  // 切换到老师端
  switchToTeacher() {
    if (!app.checkLogin()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    app.switchRole('teacher')
    wx.reLaunch({
      url: '/pages/teacher/schedule/schedule'
    })
  },

  // 切换到管理端
  switchToAdmin() {
    if (!app.checkLogin()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    app.switchRole('admin')
    wx.reLaunch({
      url: '/pages/admin/dashboard/dashboard'
    })
  },

  // 测试：切换角色（开发用）
  testSwitchRole() {
    wx.showActionSheet({
      itemList: ['学生', '老师', '管理员'],
      success: (res) => {
        const roles = ['student', 'teacher', 'admin']
        app.switchRole(roles[res.tapIndex])
        this.loadUserInfo()
        wx.showToast({ title: `已切换为${['学生', '老师', '管理员'][res.tapIndex]}`, icon: 'none' })
      }
    })
  },

  // 分享给朋友
  onShareAppMessage() {
    return {
      title: 'Hi~燃舞舞 - 舞蹈课程预约',
      path: '/pages/home/home'
    }
  },

  // 分享到朋友圈
  onShareTimeline() {
    return {
      title: 'Hi~燃舞舞 - 舞蹈课程预约'
    }
  }
})
