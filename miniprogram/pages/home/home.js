// pages/home/home.js
const app = getApp()
const util = require('../../utils/util.js')

Page({
  data: {
    banners: [
      {
        id: 1,
        tag: '热门活动',
        title: '燃情夏日·街舞集训营',
        desc: '此夏不留白，释放你的多巴胺',
        emoji: '💃',
        image: 'https://images.unsplash.com/photo-1535525153412-5a42439a210d?auto=format&fit=crop&w=750&q=80',
        gradient: 'linear-gradient(135deg, #1a0533 0%, #6d1a7a 50%, #ec4899 100%)'
      },
      {
        id: 2,
        tag: '新课上线',
        title: 'K-POP 韩舞专场',
        desc: '跟着偶像的节奏一起燃',
        emoji: '🎵',
        image: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=750&q=80',
        gradient: 'linear-gradient(135deg, #0c1a3a 0%, #1e40af 50%, #7c3aed 100%)'
      },
      {
        id: 3,
        tag: '少儿特惠',
        title: '少儿街舞启蒙班',
        desc: '新学员首月5折，激发舞蹈天赋',
        emoji: '⭐',
        image: 'https://images.unsplash.com/photo-1511334089307-ff73e97dff22?auto=format&fit=crop&w=750&q=80',
        gradient: 'linear-gradient(135deg, #1a1a00 0%, #b45309 50%, #f59e0b 100%)'
      },
      {
        id: 4,
        tag: '经典课程',
        title: '优雅中国舞·身韵课',
        desc: '传承国风之美，塑造优雅气质',
        emoji: '🌸',
        image: 'https://images.unsplash.com/photo-1518834107812-67b0b7c58434?auto=format&fit=crop&w=750&q=80',
        gradient: 'linear-gradient(135deg, #0f2a1a 0%, #065f46 50%, #10b981 100%)'
      }
    ],
    notices: [
      { id: 1, content: '春季班火热报名中，名额有限请尽快预约！' },
      { id: 2, content: '恭喜Lisa老师荣获市级舞蹈大赛金奖！' },
      { id: 3, content: '邀请好友上课，双方各得2课时奖励！' },
      { id: 4, content: '门店营业时间：10:00-22:00' }
    ],
    hotCourses: [],
    teachers: [],
    loading: true
  },

  onLoad() {
    this.loadHotCourses()
    this.loadTeachers()
  },

  onShow() {
    if (!app.checkLogin()) {
      this.autoLogin()
    }
  },

  onPullDownRefresh() {
    this.loadHotCourses().then(() => wx.stopPullDownRefresh())
  },

  async autoLogin() {
    try { await app.login() } catch (e) {}
  },

  async loadHotCourses() {
    try {
      this.setData({ loading: true })
      const courses = await app.request({ url: '/courses', method: 'GET', data: { limit: 6 } })
      const list = Array.isArray(courses) ? courses : (courses.list || [])
      this.setData({
        hotCourses: list.map(c => ({
          ...c,
          categoryText: util.categoryMap[c.category] || c.category,
          tags_list: c.tags ? c.tags.split(',') : []
        })),
        loading: false
      })
    } catch (e) {
      this.setData({ loading: false })
      this.setData({
        hotCourses: [
          { id: 1, title: '燃脂 K-POP', instructor: 'Lisa T.', categoryText: '成人', icon: '💃', image: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=400&q=80', gradientClass: 'gradient-pink', tags_list: ['流行', '燃脂'], credits: 1 },
          { id: 2, title: '少儿街舞 HipHop', instructor: 'Jay Z.', categoryText: '少儿', icon: '⭐', image: 'https://images.unsplash.com/photo-1533106958148-daaeab8b83fe?auto=format&fit=crop&w=400&q=80', gradientClass: 'gradient-orange', tags_list: ['节奏感', '自信'], credits: 1 },
          { id: 3, title: '优雅体态·中国舞', instructor: '王老师', categoryText: '中老年', icon: '🌸', image: 'https://images.unsplash.com/photo-1518834107812-67b0b7c58434?auto=format&fit=crop&w=400&q=80', gradientClass: 'gradient-purple', tags_list: ['身韵', '气质'], credits: 1 },
          { id: 4, title: 'Jazz 爵士基础班', instructor: 'Mia C.', categoryText: '成人', icon: '🎵', image: 'https://images.unsplash.com/photo-1524594152303-9fd13543fe6e?auto=format&fit=crop&w=400&q=80', gradientClass: 'gradient-cyan', tags_list: ['优雅', '性感'], credits: 1 },
          { id: 5, title: '拉丁舞·伦巴入门', instructor: '陈教练', categoryText: '成人', icon: '🔥', image: 'https://images.unsplash.com/photo-1656709189069-eee9849829d5?auto=format&fit=crop&w=400&q=80', gradientClass: 'gradient-red', tags_list: ['热情', '双人'], credits: 1 },
          { id: 6, title: '少儿芭蕾形体课', instructor: '林老师', categoryText: '少儿', icon: '🩰', image: 'https://images.unsplash.com/photo-1528224564567-1611757a2909?auto=format&fit=crop&w=400&q=80', gradientClass: 'gradient-rose', tags_list: ['形体', '优雅'], credits: 1 }
        ]
      })
    }
  },

  loadTeachers() {
    this.setData({
      teachers: [
        { id: 1, name: 'Lisa T.', specialty: 'K-POP / 韩舞', badge: '金牌', gradientClass: 'gradient-pink' },
        { id: 2, name: 'Jay Z.', specialty: 'HipHop / 街舞', badge: '人气', gradientClass: 'gradient-orange' },
        { id: 3, name: '王老师', specialty: '中国舞 / 古典', badge: '资深', gradientClass: 'gradient-purple' },
        { id: 4, name: 'Mia C.', specialty: 'Jazz / 爵士', badge: '', gradientClass: 'gradient-cyan' },
        { id: 5, name: '陈教练', specialty: '拉丁舞 / 国标', badge: '专业', gradientClass: 'gradient-red' },
        { id: 6, name: '林老师', specialty: '少儿芭蕾', badge: '', gradientClass: 'gradient-rose' },
        { id: 7, name: '张老师', specialty: '太极 / 养生舞', badge: '', gradientClass: 'gradient-teal' },
        { id: 8, name: '秋子', specialty: 'Urban / 编舞', badge: '新锐', gradientClass: 'gradient-green' }
      ]
    })
  },

  goToCourses(e) {
    const category = e.currentTarget.dataset.category || ''
    app.globalData.selectedCategory = category
    wx.switchTab({ url: '/pages/courses/courses' })
  },

  goToCourseDetail(e) {
    wx.navigateTo({ url: `/pages/course-detail/course-detail?id=${e.currentTarget.dataset.id}` })
  },

  goToTeachers() {
    wx.navigateTo({ url: '/pages/membership/membership' })
  },

  goToTeacherDetail(e) {
    wx.navigateTo({ url: '/pages/membership/membership' })
  },

  goToAbout() {
    wx.navigateTo({ url: '/pages/membership/membership' })
  },

  goToNotice() {
    wx.showModal({
      title: '最新公告',
      content: this.data.notices.map(n => n.content).join('\n\n'),
      showCancel: false
    })
  },

  callPhone() {
    wx.makePhoneCall({ phoneNumber: '18908689819' })
  },

  openMap() {
    wx.openLocation({
      latitude: 30.387,
      longitude: 114.876,
      name: 'Hi~燃舞舞 旗舰店',
      address: '湖北省鄂州市鄂城区燕矶镇舞蹈中心2楼'
    })
  },

  onShareAppMessage() {
    return { title: 'Hi~燃舞舞 - 舞蹈课程预约', path: '/pages/home/home' }
  },

  onShareTimeline() {
    return { title: 'Hi~燃舞舞 - 舞蹈课程预约' }
  }
})
