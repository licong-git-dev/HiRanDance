// pages/teacher/profile/profile.js
const app = getApp()

Page({
  data: {
    userInfo: null,
    stats: {
      totalCourses: 0,
      totalStudents: 0,
      thisMonthIncome: 0,
      totalClasses: 0,
      rating: 0,
      thisWeekClasses: 0
    },
    todaySchedules: [],
    recentActivity: [],
    loading: true
  },

  onLoad() {
    this.loadProfile()
  },

  onShow() {
    this.setData({
      userInfo: app.globalData.userInfo
    })
    this.loadStats()
    this.loadTodaySchedules()
    this.loadRecentActivity()
  },

  async loadProfile() {
    this.setData({
      userInfo: app.globalData.userInfo || {
        nickname: 'Lisa T.',
        avatar: '',
        phone: '138****1234',
        role: 'teacher',
        specialty: 'K-POP / 韩舞',
        experience: '8年',
        intro: '毕业于首尔艺术大学舞蹈系，曾为多位韩流明星伴舞'
      }
    })
  },

  async loadStats() {
    try {
      const stats = await app.request({
        url: '/teacher/stats',
        method: 'GET'
      })
      this.setData({ stats, loading: false })
    } catch (e) {
      // 模拟数据
      this.setData({
        stats: {
          totalCourses: 8,
          totalStudents: 256,
          thisMonthIncome: 12800,
          totalClasses: 45,
          rating: 4.9,
          thisWeekClasses: 12
        },
        loading: false
      })
    }
  },

  loadTodaySchedules() {
    // 模拟今日排课数据
    const today = new Date()
    const formatDate = (d) => {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    }

    this.setData({
      todaySchedules: [
        {
          id: 1,
          course_title: '燃脂 K-POP',
          timeRange: '10:00 - 11:30',
          location: '舞蹈室A',
          booked_count: 15,
          max_capacity: 20,
          status: 'upcoming',
          icon: '💃',
          gradientClass: 'gradient-pink'
        },
        {
          id: 2,
          course_title: '少儿街舞 HipHop',
          timeRange: '14:00 - 15:30',
          location: '舞蹈室B',
          booked_count: 12,
          max_capacity: 15,
          status: 'upcoming',
          icon: '🔥',
          gradientClass: 'gradient-orange'
        },
        {
          id: 3,
          course_title: '爵士舞进阶',
          timeRange: '19:00 - 20:30',
          location: '舞蹈室A',
          booked_count: 18,
          max_capacity: 20,
          status: 'upcoming',
          icon: '🎭',
          gradientClass: 'gradient-purple'
        }
      ]
    })
  },

  loadRecentActivity() {
    // 模拟最近活动
    this.setData({
      recentActivity: [
        { id: 1, type: 'booking', text: '小明 预约了您的 燃脂K-POP 课程', time: '10分钟前', icon: '📅' },
        { id: 2, type: 'review', text: '舞蹈爱好者 给您的课程评了5星', time: '1小时前', icon: '⭐' },
        { id: 3, type: 'income', text: '收到课程收入 ¥360', time: '2小时前', icon: '💰' },
        { id: 4, type: 'cancel', text: 'KK 取消了明天的预约', time: '3小时前', icon: '❌' }
      ]
    })
  },

  // 菜单项点击
  goToSchedule() {
    wx.navigateTo({
      url: '/pages/teacher/schedule/schedule'
    })
  },

  goToIncome() {
    wx.navigateTo({
      url: '/pages/teacher/income/income'
    })
  },

  goToCourses() {
    wx.navigateTo({
      url: '/pages/teacher/course-edit/course-edit'
    })
  },

  goToStudents() {
    wx.navigateTo({
      url: '/pages/teacher/students/students'
    })
  },

  // 快捷操作
  startCheckin(e) {
    const scheduleId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/teacher/checkin/checkin?scheduleId=${scheduleId}`
    })
  },

  viewScheduleDetail(e) {
    const scheduleId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/teacher/students/students?scheduleId=${scheduleId}`
    })
  },

  // 切换到学生视角
  switchToStudent() {
    app.switchRole('student')
    wx.reLaunch({
      url: '/pages/home/home'
    })
  },

  // 退出登录
  logout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          app.logout()
          wx.reLaunch({
            url: '/pages/home/home'
          })
        }
      }
    })
  }
})
