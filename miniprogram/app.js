// app.js
App({
  globalData: {
    userInfo: null,
    openid: null,
    // 用户角色: student(学生), teacher(老师), admin(管理员)
    userRole: 'student',
    // 云开发环境ID
    cloudEnv: 'cloudbase-8g8b37buhfrya6ac',
    // 云开发是否初始化成功
    cloudReady: false,
    // 数据库引用
    db: null
  },

  onLaunch() {
    // 初始化云开发
    this.initCloud()

    // 检查本地存储的登录状态
    const userInfo = wx.getStorageSync('userInfo')
    const userRole = wx.getStorageSync('userRole')
    const openid = wx.getStorageSync('openid')

    if (userInfo && openid) {
      this.globalData.userInfo = userInfo
      this.globalData.userRole = this.normalizeRole(userRole, userInfo.role)
      this.globalData.openid = openid
    }
  },

  normalizeRole(role, actualRole = 'student') {
    const roleHierarchy = {
      student: ['student'],
      teacher: ['student', 'teacher'],
      admin: ['student', 'teacher', 'admin']
    }
    const safeActualRole = roleHierarchy[actualRole] ? actualRole : 'student'
    return roleHierarchy[safeActualRole].includes(role) ? role : safeActualRole
  },

  // 初始化云开发
  initCloud() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
      return
    }

    wx.cloud.init({
      env: this.globalData.cloudEnv,
      traceUser: true
    })

    this.globalData.db = wx.cloud.database()
    this.globalData.cloudReady = true
    console.log('云开发初始化成功')
  },

  // 云开发登录
  login(userInfo = {}) {
    return new Promise((resolve, reject) => {
      if (!this.globalData.cloudReady) {
        reject(new Error('云开发未初始化，无法登录'))
        return
      }

      wx.cloud.callFunction({
        name: 'login',
        data: {
          userInfo: userInfo
        }
      }).then(res => {
        if (res.result && res.result.code === 0) {
          const { openid, user } = res.result.data

          const actualRole = user.role || 'student'
          this.globalData.openid = openid
          this.globalData.userInfo = user
          this.globalData.userRole = this.normalizeRole(actualRole, actualRole)

          // 保存到本地存储
          wx.setStorageSync('openid', openid)
          wx.setStorageSync('userInfo', user)
          wx.setStorageSync('userRole', this.globalData.userRole)

          resolve(user)
        } else {
          reject(new Error(res.result?.message || '登录失败'))
        }
      }).catch(err => {
        console.error('云函数登录失败:', err)
        reject(err)
      })
    })
  },

  // 模拟登录（云开发未就绪时使用）
  mockLogin(userInfo = {}) {
    return new Promise((resolve) => {
      const mockUser = {
        id: 'mock_' + Date.now(),
        nickname: userInfo.nickName || '舞蹈爱好者',
        avatar: userInfo.avatarUrl || '',
        phone: '',
        balance: 10,
        points: 0,
        role: 'student',
        membershipLevel: '普通会员'
      }

      this.globalData.openid = 'mock_openid_' + Date.now()
      this.globalData.userInfo = mockUser
      this.globalData.userRole = 'student'

      wx.setStorageSync('openid', this.globalData.openid)
      wx.setStorageSync('userInfo', mockUser)
      wx.setStorageSync('userRole', 'student')

      resolve(mockUser)
    })
  },

  // 手机号快捷登录
  phoneLogin(e) {
    return new Promise((resolve, reject) => {
      if (e.detail.errMsg !== 'getPhoneNumber:ok') {
        reject(new Error('用户拒绝授权手机号'))
        return
      }

      // 使用云开发登录（会自动获取openid）
      this.login().then(resolve).catch(reject)
    })
  },

  // 检查登录状态
  checkLogin() {
    return !!this.globalData.openid && !!this.globalData.userInfo
  },

  // 获取用户角色
  getUserRole() {
    return this.globalData.userRole || 'student'
  },

  // 检查是否是老师
  isTeacher() {
    return this.globalData.userRole === 'teacher' || this.globalData.userRole === 'admin'
  },

  // 检查是否是管理员
  isAdmin() {
    return this.globalData.userRole === 'admin'
  },

  // 切换本地视角，不提升真实业务权限
  switchRole(role) {
    if (!['student', 'teacher', 'admin'].includes(role)) {
      return false
    }

    const actualRole = this.globalData.userInfo?.role || 'student'
    const safeRole = this.normalizeRole(role, actualRole)
    this.globalData.userRole = safeRole
    wx.setStorageSync('userRole', safeRole)

    return safeRole === role
  },

  // 退出登录
  logout() {
    this.globalData.openid = null
    this.globalData.userInfo = null
    this.globalData.userRole = 'student'
    wx.removeStorageSync('openid')
    wx.removeStorageSync('userInfo')
    wx.removeStorageSync('userRole')
  },

  // 调用云函数
  callFunction(name, data = {}) {
    return new Promise((resolve, reject) => {
      if (!this.globalData.cloudReady) {
        reject(new Error('云开发未初始化'))
        return
      }

      wx.cloud.callFunction({
        name: name,
        data: data
      }).then(res => {
        if (res.result && res.result.code === 0) {
          resolve(res.result.data)
        } else {
          reject(new Error(res.result?.message || '请求失败'))
        }
      }).catch(err => {
        console.error(`云函数 ${name} 调用失败:`, err)
        reject(err)
      })
    })
  },

  // 获取数据库引用
  getDB() {
    if (!this.globalData.db) {
      this.globalData.db = wx.cloud.database()
    }
    return this.globalData.db
  },

  // 兼容旧的 request 方法（调用云函数）
  request(options) {
    const url = options.url || ''
    const data = options.data || {}

    // 路由表：支持精确匹配和正则匹配
    // 精确匹配优先，然后按顺序尝试正则
    const exactRoutes = {
      // 用户与认证
      '/student/credits': { fn: 'getCredits' },
      '/student/credits/detail': { fn: 'getCredits', merge: { action: 'detail' } },
      '/student/credits/history': { fn: 'getCredits', merge: { action: 'history' } },
      '/student/orders/create': { fn: 'createOrder' },
      '/student/orders/pending': { fn: 'getPendingOrders', merge: { status: 'pending' } },
      '/student/stats': { fn: 'getStudentStats' },
      '/auth/me': { fn: 'login', merge: { action: 'refresh' } },
      '/auth/wechat-login': { fn: 'login' },

      // 课程与排课
      '/courses': { fn: 'getCourses' },
      '/courses/schedules/available': { fn: 'getSchedules', merge: { available: true } },
      '/packages': { fn: 'getPackages' },
      '/schedules': { fn: 'getSchedules' },

      // 预约
      '/bookings': { fn: 'getBookings' },
      '/bookings/create': { fn: 'createBooking' },
      '/bookings/cancel': { fn: 'cancelBooking' },

      // 会员
      '/membership/cards': { fn: 'getPackages' },
      '/membership/orders': { fn: 'createOrder' },

      // 老师
      '/teacher/schedules': { fn: 'getSchedules' },
      '/teacher/schedules/create': { fn: 'createSchedule' },
      '/teacher/checkin': { fn: 'checkin', merge: { action: 'checkin' } },
      '/teacher/checkin/absent': { fn: 'checkin', merge: { action: 'markAbsent' } },
      '/teacher/courses': { fn: 'updateCourse', merge: { action: 'create' } },
      '/teacher/income': { fn: 'getTeacherIncome' },
      '/teacher/stats': { fn: 'getTeacherStats' },

      // 管理员
      '/admin/dashboard': { fn: 'getAdminDashboard' },
      '/admin/orders': { fn: 'getPendingOrders' },
      '/admin/orders/pending': { fn: 'getPendingOrders' },
      '/admin/orders/confirm': { fn: 'adminConfirmOrder' },
      '/admin/courses': { fn: 'getCourses', merge: { includeInactive: true } },
      '/admin/finance': { fn: 'getAdminFinance' },
      '/admin/credits/issue': { fn: 'issueCredits' },
      '/admin/users': { fn: 'getUsers' },
      '/admin/teachers': { fn: 'getUsers', merge: { action: 'createTeacher' } },
      '/admin/settings': { fn: 'getAdminSettings' },
      '/admin/init': { fn: 'initData' },
      '/admin/setAdmin': { fn: 'setAdmin' }
    }

    // 动态路由规则（带路径参数）
    const dynamicRoutes = [
      // 课程详情
      { pattern: /^\/courses\/([^/]+)$/, fn: 'getCourses', paramKey: 'courseId' },
      { pattern: /^\/courses\/([^/]+)\/schedules$/, fn: 'getSchedules', paramKey: 'courseId' },

      // 排课详情
      { pattern: /^\/schedules\/([^/]+)$/, fn: 'getSchedules', paramKey: 'scheduleId' },

      // 预约操作（含 ID）
      { pattern: /^\/bookings\/([^/]+)\/cancel$/, fn: 'cancelBooking', paramKey: 'bookingId' },
      { pattern: /^\/student\/orders\/([^/]+)\/cancel$/, fn: 'createOrder', paramKey: 'orderNo', merge: { action: 'cancel' } },

      // 老师排课操作
      { pattern: /^\/teacher\/schedules\/([^/]+)\/students$/, fn: 'checkin', paramKey: 'scheduleId', merge: { action: 'getStudents' } },
      { pattern: /^\/teacher\/schedules\/([^/]+)\/checkin$/, fn: 'checkin', paramKey: 'scheduleId', merge: { action: 'getStudents' } },
      { pattern: /^\/teacher\/schedules\/([^/]+)\/notify$/, fn: 'checkin', paramKey: 'scheduleId', merge: { action: 'sendNotice' } },
      { pattern: /^\/teacher\/courses\/([^/]+)$/, fn: 'updateCourse', paramKey: 'courseId', merge: { action: 'update' } },

      // 管理员订单操作
      { pattern: /^\/admin\/orders\/([^/]+)\/confirm$/, fn: 'adminConfirmOrder', paramKey: 'orderId', merge: { action: 'confirm' } },
      { pattern: /^\/admin\/orders\/([^/]+)\/reject$/, fn: 'adminConfirmOrder', paramKey: 'orderId', merge: { action: 'reject' } },

      // 管理员用户操作
      { pattern: /^\/admin\/users\/([^/]+)$/, fn: 'getUsers', paramKey: 'userId', merge: { action: 'delete' } },

      // 管理员课程操作
      { pattern: /^\/admin\/courses\/([^/]+)\/status$/, fn: 'updateCourse', paramKey: 'courseId', merge: { action: 'toggleStatus' } },
      { pattern: /^\/admin\/courses\/([^/]+)$/, fn: 'updateCourse', paramKey: 'courseId', merge: { action: 'delete' } }
    ]

    // 1. 尝试精确匹配
    const exact = exactRoutes[url]
    if (exact) {
      const mergedData = { ...data, ...(exact.merge || {}) }
      if (this.globalData.cloudReady) {
        return this.callFunction(exact.fn, mergedData)
      }
      return Promise.reject(new Error('云开发未初始化'))
    }

    // 2. 尝试动态路由匹配
    for (const route of dynamicRoutes) {
      const match = url.match(route.pattern)
      if (match) {
        const paramValue = match[1]
        const mergedData = {
          ...data,
          ...(route.merge || {}),
          [route.paramKey]: paramValue
        }
        if (this.globalData.cloudReady) {
          return this.callFunction(route.fn, mergedData)
        }
        return Promise.reject(new Error('云开发未初始化'))
      }
    }

    // 如果没有匹配到路由，返回拒绝的Promise（让页面使用模拟数据）
    console.warn('未匹配到路由:', url)
    return Promise.reject(new Error('API未实现: ' + url))
  }
})
