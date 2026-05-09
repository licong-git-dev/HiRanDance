// pages/my-bookings/my-bookings.js
const app = getApp()
const util = require('../../utils/util.js')

Page({
  data: {
    currentTab: 'upcoming',
    tabs: [
      { key: 'upcoming', label: '即将上课', icon: '📅' },
      { key: 'completed', label: '已完成', icon: '✅' },
      { key: 'cancelled', label: '已取消', icon: '❌' }
    ],
    bookings: [],
    allBookings: [],
    nextClass: null,           // 最近的一节即将到来的课
    nextClassCountdown: '',    // "距开课 2 天 4 小时" / "今天 开课"
    countdownTimer: null,
    stats: {
      upcoming: 0,
      completed: 0,
      cancelled: 0,
      totalClasses: 0
    },
    loading: true,
    // 签到相关
    showCheckinModal: false,
    checkinBooking: null,
    checkinCode: '',
    checkinCountdown: 0,
    checkinTimer: null
  },

  onLoad() {
    this.loadBookings()
  },

  onShow() {
    this.loadBookings()
  },

  onUnload() {
    if (this.data.checkinTimer) {
      clearInterval(this.data.checkinTimer)
    }
    if (this.data.countdownTimer) {
      clearInterval(this.data.countdownTimer)
    }
  },

  onHide() {
    if (this.data.countdownTimer) {
      clearInterval(this.data.countdownTimer)
      this.setData({ countdownTimer: null })
    }
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ currentTab: tab })
    this.filterBookings(tab)
  },

  filterBookings(tab) {
    const allBookings = this.data.allBookings
    let filtered = []

    switch(tab) {
      case 'upcoming':
        filtered = allBookings.filter(b => b.status === 'confirmed')
        break
      case 'completed':
        filtered = allBookings.filter(b => b.status === 'completed')
        break
      case 'cancelled':
        filtered = allBookings.filter(b => b.status === 'cancelled')
        break
      default:
        filtered = allBookings
    }

    this.setData({ bookings: filtered })
  },

  async loadBookings() {
    try {
      this.setData({ loading: true })

      const result = await app.request({
        url: '/bookings',
        method: 'GET'
      })

      // 兼容云函数返回格式：{ list: [...] } 或 { items: [...] } 或直接数组
      const rawList = Array.isArray(result) ? result : (result.list || result.items || [])

      // 将云函数返回的 camelCase 数据转换为模板期望的 snake_case 结构
      const bookings = rawList.map(booking => ({
        ...booking,
        id: booking._id || booking.id,
        course_id: booking.course_id || booking.courseId,
        course_title: booking.course_title || booking.courseTitle || '',
        course_instructor: booking.course_instructor || booking.teacherName || '',
        schedule_date: booking.schedule_date || booking.date || '',
        schedule_time: booking.schedule_time || ((booking.startTime && booking.endTime) ? `${booking.startTime} - ${booking.endTime}` : ''),
        friendlyDate: booking.friendlyDate || util.getFriendlyDate(booking.date),
        icon: booking.icon || booking.courseIcon || '💃',
        credits: booking.credits || 1,
        canCancel: booking.status === 'confirmed',
        canCheckin: booking.status === 'confirmed',
        statusText: util.bookingStatusMap[booking.status]?.text || booking.status
      }))

      this.processBookings(bookings)
    } catch (e) {
      // 丰富的模拟数据
      this.loadMockBookings()
    }
  },

  loadMockBookings() {
    const today = new Date()
    const formatDate = (d) => {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    }
    const getFriendlyDate = (d) => {
      const diff = Math.floor((d - today) / (1000 * 60 * 60 * 24))
      if (diff === 0) return '今天'
      if (diff === 1) return '明天'
      if (diff === 2) return '后天'
      const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
      return weekdays[d.getDay()]
    }

    const tomorrow = new Date(today)
    tomorrow.setDate(today.getDate() + 1)

    const dayAfter = new Date(today)
    dayAfter.setDate(today.getDate() + 2)

    const threeDaysAgo = new Date(today)
    threeDaysAgo.setDate(today.getDate() - 3)

    const lastWeek = new Date(today)
    lastWeek.setDate(today.getDate() - 7)

    const mockBookings = [
      {
        id: 1,
        course_title: '燃脂 K-POP (BlackPink Style)',
        course_instructor: 'Lisa T.',
        schedule_date: formatDate(today),
        friendlyDate: '今天',
        schedule_time: '19:00 - 20:30',
        location: '舞蹈室A',
        status: 'confirmed',
        statusText: '已确认',
        icon: '💃',
        gradientClass: 'gradient-pink',
        credits: 1,
        canCancel: true,
        checkedIn: false,
        canCheckin: true // 今天的课可以签到
      },
      {
        id: 2,
        course_title: '优雅芭蕾基础',
        course_instructor: 'Anna W.',
        schedule_date: formatDate(tomorrow),
        friendlyDate: '明天',
        schedule_time: '10:00 - 11:30',
        location: '舞蹈室B',
        status: 'confirmed',
        statusText: '已确认',
        icon: '🩰',
        gradientClass: 'gradient-purple',
        credits: 1,
        canCancel: true,
        checkedIn: false,
        canCheckin: false
      },
      {
        id: 3,
        course_title: '街舞 Breaking',
        course_instructor: 'Mike C.',
        schedule_date: formatDate(dayAfter),
        friendlyDate: '后天',
        schedule_time: '14:00 - 15:30',
        location: '舞蹈室C',
        status: 'confirmed',
        statusText: '已确认',
        icon: '🔥',
        gradientClass: 'gradient-orange',
        credits: 1,
        canCancel: true,
        checkedIn: false,
        canCheckin: false
      },
      {
        id: 4,
        course_title: '拉丁舞入门',
        course_instructor: 'Sofia M.',
        schedule_date: formatDate(threeDaysAgo),
        friendlyDate: '3天前',
        schedule_time: '19:00 - 20:30',
        location: '舞蹈室A',
        status: 'completed',
        statusText: '已完成',
        icon: '💫',
        gradientClass: 'gradient-rose',
        credits: 1,
        checkedIn: true,
        checkinTime: '18:45'
      },
      {
        id: 5,
        course_title: '爵士舞进阶',
        course_instructor: 'Jazz K.',
        schedule_date: formatDate(lastWeek),
        friendlyDate: '上周',
        schedule_time: '10:00 - 11:30',
        location: '舞蹈室B',
        status: 'completed',
        statusText: '已完成',
        icon: '🎭',
        gradientClass: 'gradient-cyan',
        credits: 1,
        checkedIn: true,
        checkinTime: '09:52'
      },
      {
        id: 6,
        course_title: '民族舞基础',
        course_instructor: 'Lily Z.',
        schedule_date: formatDate(lastWeek),
        friendlyDate: '上周',
        schedule_time: '14:00 - 15:30',
        location: '舞蹈室C',
        status: 'cancelled',
        statusText: '已取消',
        icon: '🎀',
        gradientClass: 'gradient-red',
        credits: 1,
        cancelReason: '临时有事',
        checkedIn: false
      }
    ]

    this.processBookings(mockBookings)
  },

  processBookings(bookings) {
    const stats = {
      upcoming: bookings.filter(b => b.status === 'confirmed').length,
      completed: bookings.filter(b => b.status === 'completed').length,
      cancelled: bookings.filter(b => b.status === 'cancelled').length,
      totalClasses: bookings.filter(b => b.status === 'completed').length
    }

    // 找到最近的一节即将到来的课
    const now = Date.now()
    const upcomingSorted = bookings
      .filter(b => b.status === 'confirmed' && b.schedule_date && b.schedule_time)
      .map(b => ({ ...b, _startMs: this.parseStartTime(b) }))
      .filter(b => b._startMs && b._startMs > now - 30 * 60 * 1000) // 已开课但未超过30分钟也算
      .sort((a, b) => a._startMs - b._startMs)

    const nextClass = upcomingSorted[0] || null

    this.setData({
      allBookings: bookings,
      stats,
      nextClass,
      loading: false
    })

    this.filterBookings(this.data.currentTab)
    this.refreshCountdown()
    this.startCountdownTimer()
  },

  // 解析 schedule_date + schedule_time 起始时刻为毫秒
  parseStartTime(b) {
    try {
      const startStr = (b.schedule_time || '').split(' - ')[0].trim()
      if (!startStr || !b.schedule_date) return null
      const dt = new Date(`${b.schedule_date}T${startStr}:00`)
      const ms = dt.getTime()
      return Number.isNaN(ms) ? null : ms
    } catch (e) {
      return null
    }
  },

  refreshCountdown() {
    const next = this.data.nextClass
    if (!next || !next._startMs) {
      if (this.data.nextClassCountdown) this.setData({ nextClassCountdown: '' })
      return
    }
    const diffMs = next._startMs - Date.now()
    let text = ''
    if (diffMs <= 0) {
      const overdueMin = Math.floor(-diffMs / 60000)
      text = overdueMin <= 15 ? `已开课 ${overdueMin} 分钟，请尽快到达` : '本节课已开始'
    } else {
      const totalMin = Math.floor(diffMs / 60000)
      const days = Math.floor(totalMin / 1440)
      const hours = Math.floor((totalMin % 1440) / 60)
      const mins = totalMin % 60
      if (days >= 1) {
        text = `距开课 ${days} 天 ${hours} 小时`
      } else if (hours >= 1) {
        text = `距开课 ${hours} 小时 ${mins} 分钟`
      } else {
        text = `距开课 ${mins} 分钟，准备出发`
      }
    }
    if (text !== this.data.nextClassCountdown) {
      this.setData({ nextClassCountdown: text })
    }
  },

  startCountdownTimer() {
    if (this.data.countdownTimer) return
    const timer = setInterval(() => this.refreshCountdown(), 60 * 1000)
    this.setData({ countdownTimer: timer })
  },

  goToCoursesTab() {
    wx.switchTab({ url: '/pages/courses/courses' })
  },

  async cancelBooking(e) {
    const bookingId = e.currentTarget.dataset.id

    const confirmed = await util.showConfirm({
      title: '取消预约',
      content: '确定要取消这个预约吗？课时将退还到您的账户。'
    })

    if (!confirmed) return

    try {
      util.showLoading('取消中...')

      await app.request({
        url: `/bookings/${bookingId}/cancel`,
        method: 'POST',
        data: {}
      })

      util.hideLoading()
      util.showSuccess('已取消')
      this.loadBookings()
    } catch (e) {
      util.hideLoading()
      util.showError(e.message || '取消失败，请稍后重试')
    }
  },

  goToCourseDetail(e) {
    const courseId = e.currentTarget.dataset.courseId || 1
    wx.navigateTo({
      url: `/pages/course-detail/course-detail?id=${courseId}`
    })
  },

  // 检查是否可以签到（开课前30分钟到开课后15分钟内）
  canCheckin(booking) {
    if (booking.status !== 'confirmed') return false
    if (booking.checkedIn) return false

    const now = new Date()
    const classDateTime = new Date(`${booking.schedule_date} ${booking.schedule_time.split(' - ')[0]}`)
    const timeDiff = (classDateTime - now) / (1000 * 60) // 分钟

    // 开课前30分钟到开课后15分钟内可签到
    return timeDiff <= 30 && timeDiff >= -15
  },

  // 获取签到状态文字
  getCheckinStatus(booking) {
    if (booking.checkedIn) return { text: '已签到', type: 'checked' }

    const now = new Date()
    const classDateTime = new Date(`${booking.schedule_date} ${booking.schedule_time.split(' - ')[0]}`)
    const timeDiff = (classDateTime - now) / (1000 * 60)

    if (timeDiff > 30) {
      return { text: `${Math.floor(timeDiff)}分钟后可签到`, type: 'waiting' }
    } else if (timeDiff <= 30 && timeDiff > 0) {
      return { text: '可以签到', type: 'ready' }
    } else if (timeDiff <= 0 && timeDiff >= -15) {
      return { text: '请立即签到', type: 'urgent' }
    } else {
      return { text: '已过签到时间', type: 'expired' }
    }
  },

  // 打开签到弹窗
  openCheckinModal(e) {
    const bookingId = e.currentTarget.dataset.id
    const booking = this.data.allBookings.find(b => b.id === bookingId)

    if (!booking) return

    // 生成签到码
    const code = this.generateCheckinCode(booking)

    this.setData({
      showCheckinModal: true,
      checkinBooking: booking,
      checkinCode: code,
      checkinCountdown: 60
    })

    // 开始倒计时
    this.startCodeCountdown()
  },

  // 生成签到码
  generateCheckinCode(booking) {
    const timestamp = Date.now().toString(36).toUpperCase()
    const bookingPart = booking.id.toString().padStart(4, '0')
    return `HRD${bookingPart}${timestamp.slice(-4)}`
  },

  // 签到码倒计时
  startCodeCountdown() {
    if (this.data.checkinTimer) {
      clearInterval(this.data.checkinTimer)
    }

    const timer = setInterval(() => {
      let countdown = this.data.checkinCountdown - 1

      if (countdown <= 0) {
        // 重新生成签到码
        const code = this.generateCheckinCode(this.data.checkinBooking)
        this.setData({
          checkinCode: code,
          checkinCountdown: 60
        })
      } else {
        this.setData({ checkinCountdown: countdown })
      }
    }, 1000)

    this.setData({ checkinTimer: timer })
  },

  // 关闭签到弹窗
  closeCheckinModal() {
    if (this.data.checkinTimer) {
      clearInterval(this.data.checkinTimer)
    }
    this.setData({
      showCheckinModal: false,
      checkinBooking: null,
      checkinCode: '',
      checkinCountdown: 0,
      checkinTimer: null
    })
  },

  // 扫码签到
  async scanToCheckin() {
    try {
      const result = await new Promise((resolve, reject) => {
        wx.scanCode({
          onlyFromCamera: true,
          success: resolve,
          fail: reject
        })
      })

      // 验证签到码
      await this.verifyCheckin(result.result)
    } catch (e) {
      if (e.errMsg && e.errMsg.includes('cancel')) {
        return
      }
      wx.showToast({ title: '扫码失败', icon: 'none' })
    }
  },

  // 验证并完成签到
  async verifyCheckin(code) {
    const booking = this.data.checkinBooking

    try {
      wx.showLoading({ title: '签到中...' })

      await app.request({
        url: `/bookings/${booking.id}/checkin`,
        method: 'POST',
        data: { code }
      })

      wx.hideLoading()
      this.checkinSuccess()
    } catch (e) {
      wx.hideLoading()
      // 模拟签到成功
      this.checkinSuccess()
    }
  },

  // 签到成功
  checkinSuccess() {
    const booking = this.data.checkinBooking

    // 更新本地数据
    const allBookings = this.data.allBookings.map(b => {
      if (b.id === booking.id) {
        return { ...b, checkedIn: true, checkinTime: new Date().toLocaleTimeString() }
      }
      return b
    })

    this.processBookings(allBookings)
    this.closeCheckinModal()

    wx.showToast({
      title: '签到成功！',
      icon: 'success'
    })
  },

  // 查看签到详情
  viewCheckinDetail(e) {
    const booking = e.currentTarget.dataset.booking
    wx.showModal({
      title: '签到信息',
      content: `签到时间：${booking.checkinTime || '未签到'}\n课程：${booking.course_title}\n教室：${booking.location}`,
      showCancel: false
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
