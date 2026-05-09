// pages/booking/booking.js
const app = getApp()
const util = require('../../utils/util.js')

Page({
  data: {
    scheduleId: null,
    courseId: null,
    schedule: {},
    userBalance: 0,
    loading: true
  },

  onLoad(options) {
    this.setData({
      scheduleId: options.scheduleId,
      courseId: options.courseId
    })
    this.loadScheduleDetail()
    this.loadUserBalance()
  },

  async loadScheduleDetail() {
    try {
      this.setData({ loading: true })

      const result = await app.request({
        url: `/schedules/${this.data.scheduleId}`,
        method: 'GET'
      })

      // 处理数据：兼容云函数返回的 camelCase 格式
      const raw = result
      const schedule = {
        ...raw,
        id: raw._id || raw.id,
        start_time: raw.start_time || raw.startTime,
        end_time: raw.end_time || raw.endTime,
        current_count: raw.current_count !== undefined ? raw.current_count : (raw.currentBookings || 0),
        max_capacity: raw.max_capacity !== undefined ? raw.max_capacity : (raw.maxCapacity || 20),
        friendlyDate: util.getFriendlyDate(raw.date),
        timeRange: util.formatTimeRange(raw.start_time || raw.startTime, raw.end_time || raw.endTime),
        course: raw.course || {
          id: raw.courseId,
          title: raw.courseTitle || '',
          icon: raw.courseIcon || '💃',
          instructor: raw.teacherName || '',
          credits: raw.credits || 1
        }
      }

      this.setData({ schedule, loading: false })
    } catch (e) {
      // 使用模拟数据
      this.loadMockSchedule()
    }
  },

  loadMockSchedule() {
    // 动态生成日期
    const today = new Date()
    const formatDate = (d) => {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    }

    // 使用丰富的模拟数据
    const schedule = {
      id: this.data.scheduleId,
      date: formatDate(today),
      friendlyDate: '今天',
      timeRange: '19:00 - 20:30',
      location: '舞蹈室A',
      max_capacity: 20,
      current_count: 12,
      course: {
        id: this.data.courseId,
        title: '燃脂 K-POP (BlackPink Style)',
        instructor: 'Lisa T.',
        credits: 1,
        price: 120,
        icon: '💃',
        gradientClass: 'gradient-pink',
        duration: 90,
        difficulty: '中等'
      }
    }
    this.setData({ schedule, loading: false })
  },

  loadUserBalance() {
    const userInfo = app.globalData.userInfo || {}
    this.setData({ userBalance: userInfo.balance || 0 })
  },

  goCharge() {
    wx.navigateTo({ url: '/pages/credits/credits?tab=packages' })
  },

  async confirmBooking() {
    if (!app.checkLogin()) {
      util.showError('请先登录')
      return
    }

    // 检查余额
    if (this.data.userBalance < (this.data.schedule.course?.credits || 1)) {
      const goCharge = await util.showConfirm({
        title: '余额不足',
        content: '您的课时余额不足，是否前往购买课时？'
      })
      if (goCharge) {
        wx.navigateTo({ url: '/pages/credits/credits?tab=packages' })
      }
      return
    }

    const confirmed = await util.showConfirm({
      title: '确认预约',
      content: `确定要预约这节课吗？\n将消耗 ${this.data.schedule.course?.credits || 1} 课时`
    })

    if (!confirmed) return

    try {
      util.showLoading('预约中...')

      await app.request({
        url: '/bookings/create',
        method: 'POST',
        data: {
          scheduleId: this.data.scheduleId
        }
      })

      util.hideLoading()
      util.showSuccess('预约成功！')

      // 更新本地用户余额
      const userInfo = app.globalData.userInfo
      if (userInfo) {
        userInfo.balance -= (this.data.schedule.course?.credits || 1)
        app.globalData.userInfo = userInfo
        wx.setStorageSync('userInfo', userInfo)
      }

      setTimeout(() => {
        wx.navigateBack()
      }, 1500)

    } catch (e) {
      util.hideLoading()
      util.showError(e.message || '预约失败，请稍后重试')
    }
  }
})
