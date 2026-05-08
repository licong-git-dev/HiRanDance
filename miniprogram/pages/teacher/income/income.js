// pages/teacher/income/income.js
const app = getApp()

Page({
  data: {
    period: 'month', // week, month, year
    stats: {
      totalIncome: 0,
      totalClasses: 0,
      totalStudents: 0,
      avgPerClass: 0
    },
    incomeList: [],
    loading: true
  },

  onLoad() {
    if (!app.isTeacher()) {
      wx.showToast({ title: '无权限访问', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }
    this.loadIncomeData()
  },

  onShow() {
    this.loadIncomeData()
  },

  onPullDownRefresh() {
    this.loadIncomeData().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  // 切换统计周期
  switchPeriod(e) {
    const period = e.currentTarget.dataset.period
    this.setData({ period })
    this.loadIncomeData()
  },

  async loadIncomeData() {
    try {
      this.setData({ loading: true })

      const result = await app.request({
        url: '/teacher/income',
        method: 'GET',
        data: { period: this.data.period }
      })

      this.setData({
        stats: result.stats,
        incomeList: result.list,
        loading: false
      })
    } catch (e) {
      this.setData({ loading: false })
      this.loadMockData()
    }
  },

  loadMockData() {
    const today = new Date()
    const mockList = []

    for (let i = 0; i < 10; i++) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      mockList.push({
        id: i + 1,
        date: date.toISOString().split('T')[0],
        course_title: ['燃脂 K-POP', '少儿街舞', '爵士舞进阶', '中国舞入门'][i % 4],
        students: Math.floor(Math.random() * 10) + 8,
        income: (Math.floor(Math.random() * 50) + 100) * 10
      })
    }

    const totalIncome = mockList.reduce((sum, item) => sum + item.income, 0)
    const totalStudents = mockList.reduce((sum, item) => sum + item.students, 0)

    this.setData({
      stats: {
        totalIncome: totalIncome,
        totalClasses: mockList.length,
        totalStudents: totalStudents,
        avgPerClass: Math.round(totalIncome / mockList.length)
      },
      incomeList: mockList
    })
  },

  // 查看详情
  viewDetail(e) {
    const id = e.currentTarget.dataset.id
    const item = this.data.incomeList.find(i => i.id === id)
    if (!item) return

    wx.showModal({
      title: '收入详情',
      content: `课程: ${item.course_title}\n日期: ${item.date}\n学生人次: ${item.students}人\n收入: ¥${item.income}`,
      showCancel: false
    })
  }
})
