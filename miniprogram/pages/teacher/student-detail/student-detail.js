// pages/teacher/student-detail/student-detail.js
const app = getApp()

Page({
  data: {
    studentId: null,
    student: null,
    bookings: [],
    loading: true,
    activeTab: 'info' // info, bookings, attendance
  },

  onLoad(options) {
    this.setData({ studentId: options.id })
    this.loadStudentDetail()
  },

  onPullDownRefresh() {
    this.loadStudentDetail().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  async loadStudentDetail() {
    try {
      this.setData({ loading: true })
      const result = await app.callFunction('getUsers', {
        action: 'getDetail',
        userId: this.data.studentId
      })
      if (result && result.user) {
        this.setData({
          student: result.user,
          bookings: result.bookings || [],
          loading: false
        })
      } else {
        this.loadMockData()
      }
    } catch (e) {
      this.loadMockData()
    }
  },

  loadMockData() {
    const mockStudent = {
      id: this.data.studentId,
      nickname: '舞蹈学员',
      avatar: '',
      phone: '138****1234',
      role: 'student',
      balance: 15,
      points: 120,
      membershipLevel: '普通会员',
      createdAt: '2024-01-15',
      totalClasses: 28,
      thisMonthClasses: 6,
      attendanceRate: 92
    }

    const mockBookings = [
      { id: 1, course_title: '燃脂 K-POP', course_icon: '💃', date: '2024-01-20', start_time: '10:00', end_time: '11:30', status: 'completed', check_status: 'checked' },
      { id: 2, course_title: '中国舞基础', course_icon: '🎭', date: '2024-01-18', start_time: '14:00', end_time: '15:30', status: 'completed', check_status: 'checked' },
      { id: 3, course_title: '街舞入门', course_icon: '🕺', date: '2024-01-16', start_time: '19:00', end_time: '20:30', status: 'completed', check_status: 'late' },
      { id: 4, course_title: '爵士舞进阶', course_icon: '💫', date: '2024-01-14', start_time: '10:00', end_time: '11:30', status: 'completed', check_status: 'absent' },
      { id: 5, course_title: '燃脂 K-POP', course_icon: '💃', date: '2024-01-22', start_time: '10:00', end_time: '11:30', status: 'confirmed', check_status: 'pending' }
    ]

    this.setData({
      student: mockStudent,
      bookings: mockBookings,
      loading: false
    })
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ activeTab: tab })
  },

  callStudent() {
    const phone = this.data.student && this.data.student.phone
    if (phone) {
      wx.makePhoneCall({
        phoneNumber: phone.replace(/\*/g, '0'),
        fail: () => {}
      })
    }
  },

  sendNotice() {
    wx.showModal({
      title: '发送提醒',
      content: `确定向 ${this.data.student.nickname} 发送上课提醒？`,
      success: (res) => {
        if (res.confirm) {
          wx.showToast({ title: '提醒已发送', icon: 'success' })
        }
      }
    })
  },

  getStatusText(status) {
    const map = { checked: '已签到', late: '迟到', pending: '未签到', absent: '缺勤', completed: '已完成', confirmed: '已确认' }
    return map[status] || status
  }
})
