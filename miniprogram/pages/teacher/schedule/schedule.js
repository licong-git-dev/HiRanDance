// pages/teacher/schedule/schedule.js
const app = getApp()
const util = require('../../../utils/util.js')

Page({
  data: {
    schedules: [],
    loading: true,
    currentDate: '',
    weekDays: [],
    stats: {
      todayClasses: 0,
      todayStudents: 0,
      weekClasses: 0
    }
  },

  onLoad() {
    if (!app.isTeacher()) {
      wx.showToast({ title: '无权限访问', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }
    this.initWeekDays()
    this.loadSchedules()
  },

  onShow() {
    this.loadSchedules()
  },

  onPullDownRefresh() {
    this.loadSchedules().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  // 初始化一周日期
  initWeekDays() {
    const today = new Date()
    const weekDays = []
    const dayNames = ['日', '一', '二', '三', '四', '五', '六']

    for (let i = 0; i < 7; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() + i)
      weekDays.push({
        date: this.formatDate(date),
        day: date.getDate(),
        dayName: dayNames[date.getDay()],
        isToday: i === 0,
        month: date.getMonth() + 1
      })
    }

    this.setData({
      weekDays,
      currentDate: this.formatDate(today)
    })
  },

  formatDate(date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  // 选择日期
  selectDate(e) {
    const date = e.currentTarget.dataset.date
    this.setData({ currentDate: date })
    this.loadSchedules()
  },

  // 加载排课数据
  async loadSchedules() {
    try {
      this.setData({ loading: true })

      const schedules = await app.request({
        url: '/teacher/schedules',
        method: 'GET',
        data: { date: this.data.currentDate }
      })

      const processedSchedules = schedules.map(schedule => ({
        ...schedule,
        timeRange: util.formatTimeRange(schedule.start_time, schedule.end_time),
        statusText: this.getStatusText(schedule)
      }))

      this.setData({
        schedules: processedSchedules,
        loading: false
      })
    } catch (e) {
      this.setData({ loading: false })
      this.loadMockData()
    }
  },

  getStatusText(schedule) {
    const now = new Date()
    const startTime = new Date(`${schedule.date} ${schedule.start_time}`)
    const endTime = new Date(`${schedule.date} ${schedule.end_time}`)

    if (now < startTime) return 'upcoming'
    if (now >= startTime && now <= endTime) return 'ongoing'
    return 'finished'
  },

  // 模拟数据
  loadMockData() {
    const courseTypes = [
      { title: '燃脂 K-POP', icon: '💃', gradient: 'gradient-pink' },
      { title: '少儿街舞 HipHop', icon: '🔥', gradient: 'gradient-orange' },
      { title: '爵士舞进阶班', icon: '🎭', gradient: 'gradient-purple' },
      { title: '优雅芭蕾', icon: '🩰', gradient: 'gradient-cyan' },
      { title: '拉丁舞入门', icon: '💫', gradient: 'gradient-rose' }
    ]

    const mockSchedules = [
      {
        id: 1,
        ...courseTypes[0],
        course_title: courseTypes[0].title,
        date: this.data.currentDate,
        start_time: '10:00:00',
        end_time: '11:30:00',
        timeRange: '10:00 - 11:30',
        location: '舞蹈室A',
        booked_count: 15,
        max_capacity: 20,
        statusText: 'upcoming',
        checkedIn: 0,
        income: 1800
      },
      {
        id: 2,
        ...courseTypes[1],
        course_title: courseTypes[1].title,
        date: this.data.currentDate,
        start_time: '14:00:00',
        end_time: '15:30:00',
        timeRange: '14:00 - 15:30',
        location: '舞蹈室B',
        booked_count: 12,
        max_capacity: 15,
        statusText: 'upcoming',
        checkedIn: 0,
        income: 1440
      },
      {
        id: 3,
        ...courseTypes[2],
        course_title: courseTypes[2].title,
        date: this.data.currentDate,
        start_time: '19:00:00',
        end_time: '20:30:00',
        timeRange: '19:00 - 20:30',
        location: '舞蹈室A',
        booked_count: 18,
        max_capacity: 20,
        statusText: 'upcoming',
        checkedIn: 0,
        income: 2160
      }
    ]

    const totalStudents = mockSchedules.reduce((sum, s) => sum + s.booked_count, 0)

    this.setData({
      schedules: mockSchedules,
      stats: {
        todayClasses: mockSchedules.length,
        todayStudents: totalStudents,
        weekClasses: 12
      }
    })
  },

  // 查看学生名单
  viewStudents(e) {
    const scheduleId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/teacher/students/students?scheduleId=${scheduleId}`
    })
  },

  // 开始签到
  startCheckin(e) {
    const scheduleId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/teacher/checkin/checkin?scheduleId=${scheduleId}`
    })
  },

  // 发布新课程
  addCourse() {
    wx.navigateTo({
      url: '/pages/teacher/course-edit/course-edit'
    })
  }
})
