// pages/order-detail/order-detail.js
const app = getApp()

Page({
  data: {
    orderNo: null,
    order: null,
    loading: true
  },

  onLoad(options) {
    this.setData({ orderNo: options.orderNo })
    this.loadOrderDetail()
  },

  async loadOrderDetail() {
    try {
      this.setData({ loading: true })
      const result = await app.callFunction('getPendingOrders', {
        action: 'getDetail',
        orderNo: this.data.orderNo
      })
      if (result && result.order) {
        this.setData({ order: result.order, loading: false })
      } else {
        this.loadMockData()
      }
    } catch (e) {
      this.loadMockData()
    }
  },

  loadMockData() {
    // 尝试从本地存储获取
    const pendingOrders = wx.getStorageSync('pendingOrders') || []
    const localOrder = pendingOrders.find(o => o.orderNo === this.data.orderNo)

    const order = localOrder || {
      orderNo: this.data.orderNo || 'ORD' + Date.now(),
      packageName: '月卡套餐',
      credits: 12,
      price: 599,
      status: 'pending',
      createdAt: new Date().toISOString(),
      statusText: '待确认',
      statusDesc: '订单已提交，等待管理员确认收款'
    }

    // 补充状态信息
    const statusMap = {
      pending: { text: '待确认', desc: '订单已提交，等待管理员确认收款', color: 'yellow' },
      confirmed: { text: '已确认', desc: '管理员已确认收款，课时已到账', color: 'green' },
      rejected: { text: '已拒绝', desc: '订单已被拒绝，请联系管理员', color: 'red' },
      cancelled: { text: '已取消', desc: '订单已取消', color: 'gray' }
    }

    const statusInfo = statusMap[order.status] || statusMap.pending
    order.statusText = statusInfo.text
    order.statusDesc = statusInfo.desc
    order.statusColor = statusInfo.color

    this.setData({ order, loading: false })
  },

  copyOrderNo() {
    wx.setClipboardData({
      data: this.data.order.orderNo,
      success: () => {
        wx.showToast({ title: '订单号已复制', icon: 'success' })
      }
    })
  },

  async cancelOrder() {
    const { order } = this.data
    if (order.status !== 'pending') {
      wx.showToast({ title: '该订单无法取消', icon: 'none' })
      return
    }

    wx.showModal({
      title: '取消订单',
      content: '确定取消该订单吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await app.request({
              url: `/student/orders/${order.orderNo}/cancel`,
              method: 'POST'
            })

            wx.showToast({ title: '订单已取消', icon: 'success' })
            this.loadOrderDetail()
          } catch (e) {
            wx.showToast({ title: e.message || '取消失败，请稍后重试', icon: 'none' })
          }
        }
      }
    })
  },

  goBack() {
    wx.navigateBack()
  }
})
