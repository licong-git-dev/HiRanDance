// pages/courses/courses.js
const app = getApp()
const util = require('../../utils/util.js')

Page({
  data: {
    courseType: 'regular',
    schedules: [],
    loading: true,
    activeCategory: '',
    searchKeyword: '',
    selectedDate: '',
    todayLabel: '',
    weekDays: []
  },

  onLoad(options) {
    if (options.category) this.setData({ activeCategory: options.category })
    this.initWeek()
    this.loadSchedules()
  },

  onShow() {
    const cat = app.globalData.selectedCategory
    if (cat !== undefined) {
      this.setData({ activeCategory: cat })
      app.globalData.selectedCategory = undefined
      this.loadSchedules()
    }
  },

  onPullDownRefresh() {
    this.loadSchedules().then(() => wx.stopPullDownRefresh())
  },

  initWeek() {
    const today = new Date()
    const dayNames = ['日','一','二','三','四','五','六']
    const weekDays = []
    for (let i = 0; i < 7; i++) {
      const d = new Date(today)
      d.setDate(today.getDate() + i)
      weekDays.push({
        dateStr: this.fmtDate(d),
        dayName: '周' + dayNames[d.getDay()],
        dayNum: d.getDate(),
        isToday: i === 0
      })
    }
    const m = today.getMonth() + 1
    const weekCn = ['日','一','二','三','四','五','六']
    const todayLabel = `${m}月${today.getDate()}日 周${weekCn[today.getDay()]}`
    this.setData({ weekDays, selectedDate: weekDays[0].dateStr, todayLabel })
  },

  fmtDate(d) {
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
  },

  // 给排期附加稀缺/状态徽章
  // 业务规则:
  //   full     -> 已满员
  //   tight    -> 名额 <= 3 (制造紧迫感, 推动下单)
  //   almost   -> 已订满 70% 以上但还有 >3 个位
  //   new      -> 当前预约人数 0 (新课冷启动, 引导首单)
  //   normal   -> 默认无徽章
  attachBadges(item) {
    const cur = Number(item.current_count || 0)
    const max = Number(item.max_capacity || 0) || 1
    const remaining = Math.max(0, max - cur)
    const ratio = cur / max

    let badge = null
    if (cur >= max) {
      badge = { type: 'full', text: '已满', tone: 'gray' }
    } else if (remaining <= 3) {
      badge = { type: 'tight', text: `仅剩 ${remaining} 位`, tone: 'red' }
    } else if (ratio >= 0.7) {
      badge = { type: 'almost', text: '即将满员', tone: 'orange' }
    } else if (cur === 0) {
      badge = { type: 'new', text: '抢首位', tone: 'blue' }
    }

    return { ...item, remaining, badge }
  },

  onTypeChange(e) {
    this.setData({ courseType: e.currentTarget.dataset.type })
  },

  onDaySelect(e) {
    this.setData({ selectedDate: e.currentTarget.dataset.date })
    this.loadSchedules()
  },

  async loadSchedules() {
    try {
      this.setData({ loading: true })
      const params = { date: this.data.selectedDate }
      if (this.data.activeCategory) params.category = this.data.activeCategory
      if (this.data.searchKeyword) params.keyword = this.data.searchKeyword

      const result = await app.request({ url: '/courses/schedules/available', method: 'GET', data: params })
      const raw = Array.isArray(result) ? result : (result.list || [])
      const processed = raw.map(s => {
        const item = {
          ...s,
          id: s._id || s.id,
          current_count: s.current_count !== undefined ? s.current_count : (s.currentBookings || 0),
          max_capacity: s.max_capacity !== undefined ? s.max_capacity : (s.maxCapacity || 20),
          timeRange: util.formatTimeRange(s.start_time || s.startTime, s.end_time || s.endTime),
          location: s.location || '舞蹈室',
          course: s.course || {
            title: s.courseTitle || s.title || '',
            icon: s.courseIcon || s.icon || '💃',
            instructor: s.teacherName || s.instructor || '',
            difficulty: s.difficulty || 'entry',
            category: s.category || '',
            credits: s.credits || 1,
            tags_list: s.tags ? s.tags.split(',') : [],
            gradientClass: s.gradientClass || 'gradient-pink'
          }
        }
        return this.attachBadges(item)
      })
      this.setData({ schedules: processed, loading: false })
    } catch (e) {
      this.setData({ loading: false })
      this.loadMockData()
    }
  },

  loadMockData() {
    const sel = this.data.selectedDate
    const mock = [
      { id:1, date:sel, timeRange:'16:00 - 17:30', location:'舞蹈室A', current_count:12, max_capacity:20, course:{ title:'Basic Jazz', instructor:'Lisa T.', difficulty:'entry', gradientClass:'gradient-pink', icon:'💃', image:'https://images.unsplash.com/photo-1524594152303-9fd13543fe6e?auto=format&fit=crop&w=300&q=80', tags_list:['爵士','入门'] } },
      { id:2, date:sel, timeRange:'17:30 - 19:00', location:'舞蹈室B', current_count:8, max_capacity:15, course:{ title:'K-POP 韩舞', instructor:'Jay Z.', difficulty:'intermediate', gradientClass:'gradient-orange', icon:'⭐', image:'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=300&q=80', tags_list:['韩舞','流行'] } },
      { id:3, date:sel, timeRange:'19:00 - 20:30', location:'舞蹈室A', current_count:18, max_capacity:20, course:{ title:'街舞 HipHop', instructor:'陈教练', difficulty:'intermediate', gradientClass:'gradient-purple', icon:'🔥', image:'https://images.unsplash.com/photo-1535525153412-5a42439a210d?auto=format&fit=crop&w=300&q=80', tags_list:['街舞','律动'] } },
      { id:4, date:sel, timeRange:'10:00 - 11:30', location:'舞蹈室C', current_count:6, max_capacity:12, course:{ title:'少儿芭蕾形体', instructor:'林老师', difficulty:'entry', gradientClass:'gradient-rose', icon:'🩰', image:'https://images.unsplash.com/photo-1528224564567-1611757a2909?auto=format&fit=crop&w=300&q=80', tags_list:['形体','少儿'] } },
      { id:5, date:sel, timeRange:'14:00 - 15:30', location:'多功能厅', current_count:20, max_capacity:20, course:{ title:'拉丁舞伦巴', instructor:'Mia C.', difficulty:'advanced', gradientClass:'gradient-red', icon:'🌹', image:'https://images.unsplash.com/photo-1508700929628-666bc8bd84ea?auto=format&fit=crop&w=300&q=80', tags_list:['拉丁','双人'] } }
    ]
    let filtered = mock
    if (this.data.activeCategory) filtered = mock.filter(s => s.course.category === this.data.activeCategory)
    if (this.data.searchKeyword) {
      const kw = this.data.searchKeyword.toLowerCase()
      filtered = filtered.filter(s => s.course.title.toLowerCase().includes(kw) || s.course.instructor.toLowerCase().includes(kw))
    }
    this.setData({ schedules: filtered.map(s => this.attachBadges(s)) })
  },

  onCategoryChange(e) {
    this.setData({ activeCategory: e.currentTarget.dataset.category })
    this.loadSchedules()
  },

  onSearchInput(e) { this.setData({ searchKeyword: e.detail.value }) },
  onSearch() { this.loadSchedules() },

  goToBooking(e) {
    const s = e.currentTarget.dataset.schedule
    if (s.current_count >= s.max_capacity) return
    wx.navigateTo({ url: `/pages/booking/booking?scheduleId=${s.id}&courseId=${s.course.id || s.id}` })
  },

  callPhone() { wx.makePhoneCall({ phoneNumber: '18908689819' }) },

  onShareAppMessage() { return { title: 'Hi~燃舞舞 - 精彩舞蹈课程等你来', path: '/pages/courses/courses' } },
  onShareTimeline() { return { title: 'Hi~燃舞舞 - 精彩舞蹈课程等你来' } }
})
