// pages/admin/dashboard/dashboard.js
const app = getApp()

Page({
  data: {
    stats: {
      todayBookings: 0,
      todayIncome: 0,
      totalStudents: 0,
      totalTeachers: 0,
      monthlyIncome: 0,
      monthlyBookings: 0,
      activeCourses: 0,
      todayClasses: 0
    },
    trends: {
      bookingsChange: 0,
      incomeChange: 0,
      studentsChange: 0
    },
    recentBookings: [],
    todaySchedules: [],
    alerts: [],
    loading: true
  },

  onLoad() {
    if (!app.isAdmin()) {
      wx.showToast({ title: '仅管理员可访问', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }
    this.loadDashboardData()
  },

  onShow() {
    this.loadDashboardData()
  },

  onPullDownRefresh() {
    this.loadDashboardData().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  async loadDashboardData() {
    try {
      this.setData({ loading: true })

      const result = await app.request({
        url: '/admin/dashboard',
        method: 'GET'
      })

      this.setData({
        stats: result.stats,
        recentBookings: result.recentBookings,
        loading: false
      })
    } catch (e) {
      this.setData({ loading: false })
      this.loadMockData()
    }
  },

  loadMockData() {
    const today = new Date()
    const formatTime = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`

    this.setData({
      stats: {
        todayBookings: 28,
        todayIncome: 3360,
        totalStudents: 256,
        totalTeachers: 8,
        monthlyIncome: 45800,
        monthlyBookings: 382,
        activeCourses: 12,
        todayClasses: 6
      },
      trends: {
        bookingsChange: 12.5,
        incomeChange: 8.3,
        studentsChange: 15.2
      },
      recentBookings: [
        { id: 1, student: '张小美', avatar: '张', course: '燃脂 K-POP', time: '10:00', status: 'confirmed', icon: '💃', gradientClass: 'gradient-pink' },
        { id: 2, student: '李芳芳', avatar: '李', course: '少儿街舞', time: '14:00', status: 'confirmed', icon: '🔥', gradientClass: 'gradient-orange' },
        { id: 3, student: '王琳琳', avatar: '王', course: '爵士舞进阶', time: '19:00', status: 'pending', icon: '🎭', gradientClass: 'gradient-purple' },
        { id: 4, student: '赵晓晓', avatar: '赵', course: '优雅芭蕾', time: '10:00', status: 'confirmed', icon: '🩰', gradientClass: 'gradient-cyan' },
        { id: 5, student: '刘丽丽', avatar: '刘', course: '拉丁舞入门', time: '14:00', status: 'pending', icon: '💫', gradientClass: 'gradient-rose' }
      ],
      todaySchedules: [
        { id: 1, course: '燃脂 K-POP', teacher: 'Lisa T.', time: '10:00-11:30', students: 15, room: '舞蹈室A', status: 'upcoming', icon: '💃', gradientClass: 'gradient-pink' },
        { id: 2, course: '少儿街舞', teacher: 'Mike C.', time: '14:00-15:30', students: 12, room: '舞蹈室B', status: 'upcoming', icon: '🔥', gradientClass: 'gradient-orange' },
        { id: 3, course: '爵士舞进阶', teacher: 'Jazz K.', time: '19:00-20:30', students: 18, room: '舞蹈室A', status: 'upcoming', icon: '🎭', gradientClass: 'gradient-purple' }
      ],
      alerts: [
        { id: 1, type: 'warning', icon: '⚠️', text: '舞蹈室C今日设备检修', time: '30分钟前' },
        { id: 2, type: 'info', icon: '📢', text: '新教师Anna W.已通过审核', time: '1小时前' },
        { id: 3, type: 'success', icon: '🎉', text: '本月营收目标已达成80%', time: '2小时前' }
      ]
    })
  },

  // 导航到各功能页面
  goToUsers() {
    wx.navigateTo({ url: '/pages/admin/users/users' })
  },

  goToCourses() {
    wx.navigateTo({ url: '/pages/admin/courses/courses' })
  },

  goToFinance() {
    wx.navigateTo({ url: '/pages/admin/finance/finance' })
  },

  goToSettings() {
    wx.navigateTo({ url: '/pages/admin/settings/settings' })
  },

  goToScheduleDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.showToast({ title: '排课详情', icon: 'none' })
  },

  handleAlert(e) {
    const id = e.currentTarget.dataset.id
    wx.showToast({ title: '已处理', icon: 'success' })
    const alerts = this.data.alerts.filter(a => a.id !== id)
    this.setData({ alerts })
  },

  // 切换角色
  switchToStudent() {
    app.switchRole('student')
    wx.reLaunch({ url: '/pages/home/home' })
  },

  switchToTeacher() {
    app.switchRole('teacher')
    wx.reLaunch({ url: '/pages/teacher/profile/profile' })
  }
})
