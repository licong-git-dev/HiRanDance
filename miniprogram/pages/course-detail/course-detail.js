// pages/course-detail/course-detail.js
const app = getApp()
const util = require('../../utils/util.js')

Page({
  data: {
    courseId: null,
    course: {},
    instructor: {},
    schedules: []
  },

  onLoad(options) {
    this.setData({ courseId: options.id })
    this.loadCourseDetail()
    this.loadSchedules()
  },

  async loadCourseDetail() {
    try {
      const course = await app.request({
        url: `/courses/${this.data.courseId}`,
        method: 'GET'
      })

      course.tags_list = course.tags ? course.tags.split(',') : []
      this.setData({ course })
    } catch (e) {
      // 丰富的模拟数据
      this.setData({
        course: {
          id: 1,
          title: '燃脂 K-POP (BlackPink Style)',
          instructor: 'Lisa T.',
          description: '跟随韩流音乐，感受 K-POP 的魅力！本课程融合了 BlackPink、BTS 等热门韩团的经典舞步，通过高强度的舞蹈动作帮助你燃烧卡路里，塑造完美身材。',
          image_url: '',
          icon: '💃',
          gradientClass: 'gradient-pink',
          tags_list: ['流行', '燃脂', '韩舞'],
          duration: 90,
          difficulty: '中等',
          suitable: '成人',
          calories: 450,
          features: [
            { icon: '🔥', text: '高效燃脂' },
            { icon: '🎵', text: '潮流音乐' },
            { icon: '💪', text: '塑形塑体' },
            { icon: '😄', text: '释放压力' }
          ]
        },
        instructor: {
          id: 1,
          name: 'Lisa T.',
          avatar: '',
          specialty: 'K-POP / 韩舞',
          experience: '8年',
          students: 500,
          rating: 4.9,
          intro: '毕业于首尔艺术大学舞蹈系，曾为多位韩流明星伴舞。擅长 K-POP、Urban 等现代舞蹈风格。',
          gradientClass: 'gradient-pink'
        }
      })
    }
  },

  async loadSchedules() {
    try {
      const schedules = await app.request({
        url: `/courses/${this.data.courseId}/schedules`,
        method: 'GET'
      })

      // 兼容云函数返回格式
      const rawList = Array.isArray(schedules) ? schedules : (schedules.list || [])

      const processed = rawList.map(s => ({
        ...s,
        id: s._id || s.id,
        current_count: s.current_count !== undefined ? s.current_count : (s.currentBookings || 0),
        max_capacity: s.max_capacity !== undefined ? s.max_capacity : (s.maxCapacity || 20),
        friendlyDate: util.getFriendlyDate(s.date),
        timeRange: util.formatTimeRange(s.start_time || s.startTime, s.end_time || s.endTime)
      }))

      this.setData({ schedules: processed })
    } catch (e) {
      // 丰富的排期数据
      this.setData({
        schedules: [
          {
            id: 1,
            friendlyDate: '今天',
            timeRange: '19:00 - 20:30',
            location: '舞蹈室A',
            current_count: 12,
            max_capacity: 20,
            status: 'available'
          },
          {
            id: 2,
            friendlyDate: '明天',
            timeRange: '10:00 - 11:30',
            location: '舞蹈室B',
            current_count: 8,
            max_capacity: 15,
            status: 'available'
          },
          {
            id: 3,
            friendlyDate: '明天',
            timeRange: '19:00 - 20:30',
            location: '舞蹈室A',
            current_count: 18,
            max_capacity: 20,
            status: 'few'
          },
          {
            id: 4,
            friendlyDate: '后天',
            timeRange: '14:00 - 15:30',
            location: '舞蹈室C',
            current_count: 20,
            max_capacity: 20,
            status: 'full'
          },
          {
            id: 5,
            friendlyDate: '周六',
            timeRange: '10:00 - 11:30',
            location: '舞蹈室A',
            current_count: 5,
            max_capacity: 20,
            status: 'available'
          }
        ]
      })
    }
  },

  goToBooking(e) {
    const schedule = e.currentTarget.dataset.schedule
    if (schedule.status === 'full') {
      wx.showToast({ title: '该时段已满', icon: 'none' })
      return
    }
    wx.navigateTo({
      url: `/pages/booking/booking?scheduleId=${schedule.id}&courseId=${this.data.courseId}`
    })
  },

  // 滚动到排期区域
  scrollToSchedule() {
    wx.pageScrollTo({
      selector: '.schedule-list',
      duration: 300
    })
  },

  // 封面图加载错误处理
  onCoverError() {
    const course = this.data.course
    course.image_url = ''
    this.setData({ course })
  },

  // 分享给朋友
  onShareAppMessage() {
    const course = this.data.course
    return {
      title: course.title || 'Hi~燃舞舞 - 舞蹈课程',
      path: `/pages/course-detail/course-detail?id=${this.data.courseId}`,
      imageUrl: course.image_url || ''
    }
  },

  // 分享到朋友圈
  onShareTimeline() {
    const course = this.data.course
    return {
      title: course.title || 'Hi~燃舞舞 - 舞蹈课程'
    }
  }
})
