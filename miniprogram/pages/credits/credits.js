// pages/credits/credits.js
const app = getApp()

Page({
  data: {
    currentTab: 'balance', // balance, history
    creditsInfo: {
      balance: 0,
      used: 0,
      expiringSoon: 0,
      expiryDate: ''
    },
    historyList: [],
    historyLoading: false,
    historyPage: 1,
    hasMoreHistory: true,
    monthlyStats: {
      used: 0,
      added: 0
    },
    loading: true
  },

  onLoad(options) {
    if (options.tab && ['balance', 'history'].includes(options.tab)) {
      this.setData({ currentTab: options.tab })
    }
    this.loadData()
  },

  onShow() {
    this.loadCreditsInfo()
  },

  onPullDownRefresh() {
    this.loadData().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  onReachBottom() {
    if (this.data.currentTab === 'history' && this.data.hasMoreHistory && !this.data.historyLoading) {
      this.loadMoreHistory()
    }
  },

  async loadData() {
    this.setData({ loading: true })
    await Promise.all([
      this.loadCreditsInfo(),
      this.loadHistoryList()
    ])
    this.setData({ loading: false })
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ currentTab: tab })
    if (tab === 'history' && this.data.historyList.length === 0) {
      this.loadHistoryList()
    }
  },

  async loadCreditsInfo() {
    try {
      const result = await app.request({
        url: '/student/credits/detail',
        method: 'GET'
      })
      this.setData({
        creditsInfo: result.credits,
        monthlyStats: result.monthlyStats || { used: 0, added: 0 }
      })
    } catch (e) {
      this.setData({
        creditsInfo: { balance: 15, used: 45, total: 60, expiringSoon: 0, expiryDate: '' },
        monthlyStats: { used: 8, added: 0 }
      })
    }
  },

  async loadHistoryList() {
    this.setData({ historyLoading: true, historyPage: 1 })
    try {
      const result = await app.request({
        url: '/student/credits/history',
        method: 'GET',
        data: { page: 1, limit: 20 }
      })
      this.setData({
        historyList: result.list || [],
        hasMoreHistory: result.hasMore || false,
        historyLoading: false
      })
    } catch (e) {
      this.setData({
        historyList: [
          { id: 1, type: 'consume', title: '燃脂 K-POP', amount: -1, balance: 14, date: '今天', time: '10:00', teacher: '王老师' },
          { id: 2, type: 'consume', title: '爵士入门', amount: -1, balance: 15, date: '昨天', time: '14:00', teacher: '李老师' },
          { id: 3, type: 'add', title: '管理员添加课时', amount: 10, balance: 16, date: '3天前', time: '15:30' },
          { id: 4, type: 'gift', title: '新人礼包', amount: 2, balance: 6, date: '7天前', time: '10:00', reason: '注册赠送' }
        ],
        hasMoreHistory: false,
        historyLoading: false
      })
    }
  },

  async loadMoreHistory() {
    if (this.data.historyLoading) return
    this.setData({ historyLoading: true })
    const nextPage = this.data.historyPage + 1
    try {
      const result = await app.request({
        url: '/student/credits/history',
        method: 'GET',
        data: { page: nextPage, limit: 20 }
      })
      this.setData({
        historyList: [...this.data.historyList, ...(result.list || [])],
        historyPage: nextPage,
        hasMoreHistory: result.hasMore || false,
        historyLoading: false
      })
    } catch (e) {
      this.setData({ hasMoreHistory: false, historyLoading: false })
    }
  },

  // 拨打门店电话
  callPhone() {
    wx.makePhoneCall({ phoneNumber: '18908689819' })
  },

  onShareAppMessage() {
    return {
      title: '一起来Hi~燃舞舞学跳舞吧！',
      path: '/pages/home/home'
    }
  }
})
