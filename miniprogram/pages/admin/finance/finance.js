// pages/admin/finance/finance.js
const app = getApp()

Page({
  data: {
    currentTab: 'overview', // overview, pending, credits
    period: 'month',
    stats: {
      totalIncome: 0,
      membershipIncome: 0,
      courseIncome: 0,
      refundAmount: 0,
      pendingCount: 0
    },
    transactions: [],
    pendingOrders: [],
    users: [],
    loading: true,
    // 发放课时弹窗
    showIssueModal: false,
    selectedUser: null,
    issueCredits: '',
    issueReason: ''
  },

  onLoad() {
    if (!app.isAdmin()) {
      wx.showToast({ title: '仅管理员可访问', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }
    this.loadFinanceData()
  },

  onShow() {
    this.loadPendingOrders()
  },

  onPullDownRefresh() {
    this.loadFinanceData().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ currentTab: tab })

    if (tab === 'pending') {
      this.loadPendingOrders()
    } else if (tab === 'credits') {
      this.loadUsers()
    }
  },

  switchPeriod(e) {
    const period = e.currentTarget.dataset.period
    this.setData({ period })
    this.loadFinanceData()
  },

  async loadFinanceData() {
    try {
      this.setData({ loading: true })
      const result = await app.request({
        url: '/admin/finance',
        method: 'GET',
        data: { period: this.data.period }
      })
      const transactions = (result.recentTransactions || []).map(item => ({
        id: item.orderId,
        type: item.type || 'membership',
        desc: item.description || '订单交易',
        user: item.userName || '未知用户',
        time: item.createdAt || '',
        amount: item.amount || 0
      }))

      this.setData({
        stats: {
          totalIncome: result.totalIncome || 0,
          membershipIncome: result.periodIncome || 0,
          courseIncome: 0,
          refundAmount: 0,
          pendingCount: result.orderStats?.pending || 0
        },
        transactions,
        loading: false
      })
    } catch (e) {
      this.loadMockData()
    }
  },

  loadMockData() {
    // 加载本地待确认订单
    const pendingOrders = wx.getStorageSync('pendingOrders') || []

    this.setData({
      stats: {
        totalIncome: 45800,
        membershipIncome: 32000,
        courseIncome: 15800,
        refundAmount: 2000,
        pendingCount: pendingOrders.length
      },
      transactions: [
        { id: 1, type: 'membership', user: '张小美', amount: 999, time: '12-08 10:30', desc: '购买月卡' },
        { id: 2, type: 'course', user: '李芳芳', amount: 120, time: '12-08 09:15', desc: '课程预约' },
        { id: 3, type: 'refund', user: '王琳琳', amount: -80, time: '12-07 16:20', desc: '取消预约退款' },
        { id: 4, type: 'membership', user: '刘小燕', amount: 2999, time: '12-07 14:00', desc: '购买季卡' }
      ],
      loading: false
    })
  },

  // 加载待确认订单
  async loadPendingOrders() {
    try {
      const result = await app.request({
        url: '/admin/orders/pending',
        method: 'GET'
      })
      const pendingOrders = (result.list || []).map(order => ({
        ...order,
        id: order._id,
        createTime: order.createdAt || ''
      }))
      this.setData({
        pendingOrders,
        'stats.pendingCount': result.total || pendingOrders.length
      })
    } catch (e) {
      // 从本地存储读取
      const pendingOrders = wx.getStorageSync('pendingOrders') || []
      this.setData({
        pendingOrders,
        'stats.pendingCount': pendingOrders.length
      })
    }
  },

  // 确认收款
  confirmOrder(e) {
    const orderId = e.currentTarget.dataset.id
    const order = this.data.pendingOrders.find(o => o.id === orderId)

    if (!order) return

    wx.showModal({
      title: '确认收款',
      content: `确认已收到 ${order.userName} 的付款 ¥${order.price}？\n\n确认后将为用户发放 ${order.credits} 课时`,
      confirmText: '确认收款',
      success: async (res) => {
        if (res.confirm) {
          await this.doConfirmOrder(order)
        }
      }
    })
  },

  async doConfirmOrder(order) {
    wx.showLoading({ title: '处理中...' })

    try {
      await app.request({
        url: `/admin/orders/${order.id}/confirm`,
        method: 'POST'
      })
      wx.hideLoading()
      wx.showToast({ title: '确认成功', icon: 'success' })
      this.loadPendingOrders()
    } catch (e) {
      wx.hideLoading()
      wx.showToast({ title: e.message || '确认失败，请稍后重试', icon: 'none' })
    }
  },

  // 拒绝订单
  rejectOrder(e) {
    const orderId = e.currentTarget.dataset.id
    const order = this.data.pendingOrders.find(o => o.id === orderId)

    if (!order) return

    wx.showModal({
      title: '拒绝订单',
      content: `确定要拒绝 ${order.userName} 的订单吗？\n\n请确保已与用户沟通`,
      confirmText: '确定拒绝',
      confirmColor: '#ef4444',
      success: async (res) => {
        if (res.confirm) {
          await this.doRejectOrder(order)
        }
      }
    })
  },

  async doRejectOrder(order) {
    wx.showLoading({ title: '处理中...' })

    try {
      await app.request({
        url: `/admin/orders/${order.id}/reject`,
        method: 'POST'
      })
      wx.hideLoading()
      wx.showToast({ title: '已拒绝', icon: 'none' })
      this.loadPendingOrders()
    } catch (e) {
      wx.hideLoading()
      wx.showToast({ title: e.message || '拒绝失败，请稍后重试', icon: 'none' })
    }
  },

  // 加载用户列表（用于手动发放课时）
  async loadUsers() {
    try {
      const result = await app.request({
        url: '/admin/users',
        method: 'GET',
        data: { role: 'student' }
      })
      this.setData({
        users: (result.list || [])
          .filter(user => user.role === 'student')
          .map(user => ({
            id: user._id,
            name: user.nickname || '未命名用户',
            phone: user.phone || '',
            balance: user.balance || 0
          }))
      })
    } catch (e) {
      // 模拟数据
      this.setData({
        users: [
          { id: 1, name: '张小美', phone: '138****1234', balance: 15 },
          { id: 2, name: '李芳芳', phone: '139****5678', balance: 8 },
          { id: 3, name: '王琳琳', phone: '137****9012', balance: 22 },
          { id: 4, name: '刘小燕', phone: '136****3456', balance: 5 },
          { id: 5, name: '陈思思', phone: '135****7890', balance: 12 }
        ]
      })
    }
  },

  // 搜索用户
  onSearchUser(e) {
    const keyword = e.detail.value.trim()
    if (!keyword) {
      this.loadUsers()
      return
    }

    const filteredUsers = this.data.users.filter(u =>
      u.name.includes(keyword) || u.phone.includes(keyword)
    )
    this.setData({ users: filteredUsers })
  },

  // 打开发放课时弹窗
  openIssueModal(e) {
    const userId = e.currentTarget.dataset.id
    const user = this.data.users.find(u => u.id === userId)

    if (!user) return

    this.setData({
      showIssueModal: true,
      selectedUser: user,
      issueCredits: '',
      issueReason: ''
    })
  },

  // 关闭发放课时弹窗
  closeIssueModal() {
    this.setData({
      showIssueModal: false,
      selectedUser: null,
      issueCredits: '',
      issueReason: ''
    })
  },

  // 输入课时数
  onCreditsInput(e) {
    this.setData({ issueCredits: e.detail.value })
  },

  // 输入原因
  onReasonInput(e) {
    this.setData({ issueReason: e.detail.value })
  },

  // 快速选择课时
  quickSelectCredits(e) {
    const credits = e.currentTarget.dataset.credits
    this.setData({ issueCredits: String(credits) })
  },

  // 快速选择原因
  quickSelectReason(e) {
    const reason = e.currentTarget.dataset.reason
    this.setData({ issueReason: reason })
  },

  // 确认发放课时
  confirmIssueCredits() {
    const { selectedUser, issueCredits, issueReason } = this.data

    if (!issueCredits || isNaN(Number(issueCredits)) || Number(issueCredits) <= 0) {
      wx.showToast({ title: '请输入有效课时数', icon: 'none' })
      return
    }

    if (!issueReason) {
      wx.showToast({ title: '请填写发放原因', icon: 'none' })
      return
    }

    const credits = Number(issueCredits)

    wx.showModal({
      title: '确认发放',
      content: `确定向 ${selectedUser.name} 发放 ${credits} 课时？\n\n原因：${issueReason}`,
      confirmText: '确认发放',
      success: async (res) => {
        if (res.confirm) {
          await this.doIssueCredits(selectedUser, credits, issueReason)
        }
      }
    })
  },

  async doIssueCredits(user, credits, reason) {
    wx.showLoading({ title: '发放中...' })

    try {
      const requestId = `${user.id}_${credits}_${reason}_${Date.now()}`
      await app.request({
        url: '/admin/credits/issue',
        method: 'POST',
        data: {
          userId: user.id,
          credits: credits,
          reason: reason,
          requestId
        }
      })
      wx.hideLoading()
      wx.showToast({ title: '发放成功', icon: 'success' })
      this.closeIssueModal()
      this.loadUsers()
    } catch (e) {
      wx.hideLoading()
      wx.showToast({ title: e.message || '发放失败，请稍后重试', icon: 'none' })
    }
  },

  // 联系用户
  contactUser(e) {
    const phone = e.currentTarget.dataset.phone
    wx.makePhoneCall({
      phoneNumber: phone.replace(/\*/g, '0'),
      fail: () => {
        wx.showToast({ title: '拨打失败', icon: 'none' })
      }
    })
  }
})
