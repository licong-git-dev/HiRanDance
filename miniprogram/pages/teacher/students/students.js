// pages/teacher/students/students.js
const app = getApp()

Page({
  data: {
    scheduleId: null,
    scheduleInfo: null,
    students: [],
    filteredStudents: [],
    // 统计数据
    stats: {
      total: 0,
      checkedIn: 0,
      unchecked: 0,
      late: 0,
      absent: 0
    },
    loading: true,
    // 筛选和搜索
    searchKeyword: '',
    filterType: 'all', // all, checked, unchecked, late, absent
    sortType: 'name', // name, credits, status
    // 操作相关
    showActionSheet: false,
    currentStudent: null,
    // 批量操作
    batchMode: false,
    selectedIds: []
  },

  onLoad(options) {
    if (!app.isTeacher()) {
      wx.showToast({ title: '无权限访问', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }
    this.setData({ scheduleId: options.scheduleId })
    this.loadStudents()
  },

  onPullDownRefresh() {
    this.loadStudents().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  async loadStudents() {
    try {
      this.setData({ loading: true })

      const result = await app.request({
        url: `/teacher/schedules/${this.data.scheduleId}/students`,
        method: 'GET'
      })

      this.processData(result)
    } catch (e) {
      this.setData({
        loading: false,
        students: [],
        filteredStudents: [],
        stats: {
          total: 0,
          checkedIn: 0,
          unchecked: 0,
          late: 0,
          absent: 0
        }
      })
      wx.showToast({ title: e.message || '加载学生失败', icon: 'none' })
    }
  },

  processData(data) {
    const students = (data.students || []).map(student => ({
      ...student,
      checked_in: !!student.checkedIn,
      check_status: student.checkStatus || 'pending',
      check_time: student.checkTime || '',
      credits_remaining: student.credits || 0
    }))
    const schedule = data.schedule || {}

    // 计算统计数据
    const stats = {
      total: students.length,
      checkedIn: students.filter(s => s.check_status === 'checked').length,
      unchecked: students.filter(s => s.check_status === 'pending').length,
      late: students.filter(s => s.check_status === 'late').length,
      absent: students.filter(s => s.check_status === 'absent').length
    }

    this.setData({
      scheduleInfo: schedule,
      students: students,
      filteredStudents: students,
      stats: stats,
      loading: false
    })
  },

  // 搜索
  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value })
    this.applyFilters()
  },

  clearSearch() {
    this.setData({ searchKeyword: '' })
    this.applyFilters()
  },

  // 筛选
  onFilterChange(e) {
    const type = e.currentTarget.dataset.type
    this.setData({ filterType: type })
    this.applyFilters()
  },

  // 排序
  onSortChange(e) {
    const sortTypes = ['name', 'credits', 'status']
    const index = e.detail.value
    const type = sortTypes[index]
    this.setData({ sortType: type })
    this.applyFilters()
  },

  applyFilters() {
    const { students, filterType, searchKeyword, sortType } = this.data
    let filtered = [...students]

    // 筛选
    if (filterType === 'checked') {
      filtered = filtered.filter(s => s.check_status === 'checked')
    } else if (filterType === 'unchecked') {
      filtered = filtered.filter(s => s.check_status === 'pending')
    } else if (filterType === 'late') {
      filtered = filtered.filter(s => s.check_status === 'late')
    } else if (filterType === 'absent') {
      filtered = filtered.filter(s => s.check_status === 'absent')
    }

    // 搜索
    if (searchKeyword) {
      const kw = searchKeyword.toLowerCase()
      filtered = filtered.filter(s =>
        s.name.toLowerCase().includes(kw) ||
        (s.phone && s.phone.includes(kw))
      )
    }

    // 排序
    if (sortType === 'name') {
      filtered.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
    } else if (sortType === 'credits') {
      filtered.sort((a, b) => a.credits_remaining - b.credits_remaining)
    } else if (sortType === 'status') {
      const statusOrder = { checked: 0, late: 1, pending: 2, absent: 3 }
      filtered.sort((a, b) => statusOrder[a.check_status] - statusOrder[b.check_status])
    }

    this.setData({ filteredStudents: filtered })
  },

  // 学生操作
  showStudentActions(e) {
    const studentId = e.currentTarget.dataset.id
    const student = this.data.students.find(s => s.id === studentId)
    this.setData({
      showActionSheet: true,
      currentStudent: student
    })
  },

  hideActionSheet() {
    this.setData({
      showActionSheet: false,
      currentStudent: null
    })
  },

  // 查看学生详情
  viewStudentDetail() {
    const student = this.data.currentStudent
    if (student) {
      wx.navigateTo({
        url: `/pages/teacher/student-detail/student-detail?id=${student.id}`
      })
    }
    this.hideActionSheet()
  },

  // 拨打电话
  callStudent(e) {
    const phone = e ? e.currentTarget.dataset.phone : (this.data.currentStudent && this.data.currentStudent.phone)
    if (phone) {
      wx.makePhoneCall({
        phoneNumber: phone.replace(/\*/g, '0'),
        fail: () => {}
      })
    }
    this.hideActionSheet()
  },

  // 签到操作
  async checkInStudent() {
    const student = this.data.currentStudent
    if (!student) return

    if (student.checked_in) {
      wx.showToast({ title: '学生已签到', icon: 'none' })
      this.hideActionSheet()
      return
    }

    try {
      await app.request({
        url: `/teacher/checkin`,
        method: 'POST',
        data: {
          scheduleId: this.data.scheduleId,
          bookingId: student.bookingId || student.id,
          status: 'checked'
        }
      })

      await this.loadStudents()
      wx.showToast({ title: '签到成功', icon: 'success' })
      this.hideActionSheet()
    } catch (e) {
      wx.showToast({ title: e.message || '签到失败', icon: 'none' })
    }
  },

  getCurrentTime() {
    const now = new Date()
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  },

  // 标记缺勤
  markAbsent() {
    const student = this.data.currentStudent
    if (!student) return

    wx.showModal({
      title: '标记缺勤',
      content: `确定将 ${student.name} 标记为缺勤？`,
      success: async (res) => {
        if (!res.confirm) {
          return
        }

        try {
          await app.request({
            url: `/teacher/checkin/absent`,
            method: 'POST',
            data: {
              scheduleId: this.data.scheduleId,
              bookingId: student.bookingId || student.id
            }
          })

          await this.loadStudents()
          wx.showToast({ title: '已标记缺勤', icon: 'success' })
          this.hideActionSheet()
        } catch (e) {
          wx.showToast({ title: e.message || '标记缺勤失败', icon: 'none' })
        }
      }
    })
  },

  // 发送通知
  sendNotice() {
    const uncheckedStudents = this.data.students.filter(s => s.check_status === 'pending')

    wx.showActionSheet({
      itemList: ['通知所有学生', `仅通知未签到 (${uncheckedStudents.length}人)`],
      success: (res) => {
        const targetCount = res.tapIndex === 0 ? this.data.students.length : uncheckedStudents.length

        if (targetCount === 0) {
          wx.showToast({ title: '没有需要通知的学生', icon: 'none' })
          return
        }

        wx.showModal({
          title: '发送通知',
          content: `确定向 ${targetCount} 名学生发送上课提醒？`,
          success: async (modalRes) => {
            if (!modalRes.confirm) {
              return
            }

            try {
              await app.request({
                url: `/teacher/schedules/${this.data.scheduleId}/notify`,
                method: 'POST',
                data: {
                  noticeTitle: '上课提醒',
                  noticeContent: `请按时参加 ${this.data.scheduleInfo?.course_title || '本节课程'}。`
                }
              })
              wx.showToast({ title: '通知已发送', icon: 'success' })
            } catch (e) {
              wx.showToast({ title: e.message || '发送通知失败', icon: 'none' })
            }
          }
        })
      }
    })
  },

  // 发送单人提醒
  sendSingleNotice() {
    const student = this.data.currentStudent
    if (!student) return

    wx.showModal({
      title: '发送提醒',
      content: `确定向 ${student.name} 发送上课提醒？`,
      success: async (res) => {
        if (!res.confirm) {
          return
        }

        try {
          await app.request({
            url: `/teacher/schedules/${this.data.scheduleId}/notify`,
            method: 'POST',
            data: {
              noticeTitle: '上课提醒',
              noticeContent: `请按时参加 ${this.data.scheduleInfo?.course_title || '本节课程'}。`
            }
          })
          wx.showToast({ title: '提醒已发送', icon: 'success' })
          this.hideActionSheet()
        } catch (e) {
          wx.showToast({ title: e.message || '发送提醒失败', icon: 'none' })
        }
      }
    })
  },

  // 进入签到页面
  goToCheckin() {
    wx.navigateTo({
      url: `/pages/teacher/checkin/checkin?scheduleId=${this.data.scheduleId}`
    })
  },

  // 导出名单
  exportList() {
    const { scheduleInfo, students, stats } = this.data
    const content = `【${scheduleInfo.course_title}】学生名单\n日期：${scheduleInfo.date}\n时间：${scheduleInfo.start_time}-${scheduleInfo.end_time}\n地点：${scheduleInfo.location}\n\n统计：共${stats.total}人，已签到${stats.checkedIn}人，迟到${stats.late}人，未签到${stats.unchecked}人，缺勤${stats.absent}人\n\n学生列表：\n${students.map((s, i) => `${i + 1}. ${s.name} ${s.phone} [${this.getStatusText(s.check_status)}]`).join('\n')}`

    wx.setClipboardData({
      data: content,
      success: () => {
        wx.showToast({ title: '已复制到剪贴板', icon: 'success' })
      }
    })
  },

  getStatusText(status) {
    const statusMap = {
      checked: '已签到',
      late: '迟到',
      pending: '未签到',
      absent: '缺勤'
    }
    return statusMap[status] || '未知'
  }
})
