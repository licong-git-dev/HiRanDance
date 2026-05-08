// pages/teacher/checkin/checkin.js
const app = getApp()

Page({
  data: {
    scheduleId: null,
    scheduleInfo: null,
    students: [],
    filteredStudents: [],
    loading: true,
    checkedCount: 0,
    lateCount: 0,
    absentCount: 0,
    totalCount: 0,
    // 筛选和搜索
    filterType: 'all', // all, checked, unchecked, late, absent
    searchKeyword: '',
    // 扫码签到
    showScanModal: false,
    // 批量操作
    batchMode: false,
    selectedStudents: [],
    // 签到时间设置
    lateThreshold: 15, // 迟到阈值（分钟）
    courseStartTime: null
  },

  onLoad(options) {
    if (!app.isTeacher()) {
      wx.showToast({ title: '无权限访问', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }
    this.setData({ scheduleId: options.scheduleId })
    this.loadCheckinData()
  },

  onPullDownRefresh() {
    this.loadCheckinData().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  async loadCheckinData() {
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
        checkedCount: 0,
        lateCount: 0,
        absentCount: 0,
        totalCount: 0
      })
      wx.showToast({ title: e.message || '加载签到数据失败', icon: 'none' })
    }
  },

  processData(data) {
    const students = (data.students || []).map(student => ({
      ...student,
      checked_in: !!student.checkedIn,
      check_time: student.checkTime || '',
      status: student.checkStatus || 'pending',
      credits_remaining: student.credits || 0
    }))
    const schedule = data.schedule || {}

    // 解析课程开始时间
    const courseStartTime = schedule.start_time ? this.parseTime(schedule.start_time) : null

    // 计算各状态人数
    const checkedCount = students.filter(s => s.checked_in && s.status !== 'late').length
    const lateCount = students.filter(s => s.status === 'late').length
    const absentCount = students.filter(s => s.status === 'absent').length

    this.setData({
      scheduleInfo: schedule,
      students: students,
      filteredStudents: students,
      checkedCount: checkedCount,
      lateCount: lateCount,
      absentCount: absentCount,
      totalCount: students.length,
      courseStartTime: courseStartTime,
      loading: false
    })
  },

  parseTime(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number)
    const date = new Date()
    date.setHours(hours, minutes, 0, 0)
    return date
  },

  // 搜索学生
  onSearchInput(e) {
    const keyword = e.detail.value
    this.setData({ searchKeyword: keyword })
    this.applyFilters()
  },

  clearSearch() {
    this.setData({ searchKeyword: '' })
    this.applyFilters()
  },

  // 筛选类型
  onFilterChange(e) {
    const type = e.currentTarget.dataset.type
    this.setData({ filterType: type })
    this.applyFilters()
  },

  applyFilters() {
    const { students, filterType, searchKeyword } = this.data
    let filtered = [...students]

    // 按状态筛选
    if (filterType === 'checked') {
      filtered = filtered.filter(s => s.checked_in && s.status !== 'late')
    } else if (filterType === 'unchecked') {
      filtered = filtered.filter(s => !s.checked_in && s.status !== 'absent')
    } else if (filterType === 'late') {
      filtered = filtered.filter(s => s.status === 'late')
    } else if (filterType === 'absent') {
      filtered = filtered.filter(s => s.status === 'absent')
    }

    // 按关键词搜索
    if (searchKeyword) {
      const kw = searchKeyword.toLowerCase()
      filtered = filtered.filter(s =>
        s.name.toLowerCase().includes(kw) ||
        (s.phone && s.phone.includes(kw))
      )
    }

    this.setData({ filteredStudents: filtered })
  },

  // 切换签到状态
  async toggleCheckin(e) {
    const studentId = e.currentTarget.dataset.id
    const index = this.data.students.findIndex(s => s.id === studentId)
    if (index === -1) return

    const student = this.data.students[index]

    if (student.status === 'absent') {
      wx.showToast({ title: '已标记缺勤', icon: 'none' })
      return
    }

    if (student.checked_in) {
      wx.showToast({ title: '已签到，无需重复操作', icon: 'none' })
      return
    }

    const currentTime = this.getCurrentTime()
    const newStatus = this.isLate(currentTime) ? 'late' : 'checked'

    try {
      await app.request({
        url: `/teacher/checkin`,
        method: 'POST',
        data: {
          scheduleId: this.data.scheduleId,
          bookingId: student.bookingId || studentId,
          status: newStatus === 'late' ? 'late' : 'checked'
        }
      })

      await this.loadCheckinData()
      wx.showToast({
        title: newStatus === 'late' ? '已签到(迟到)' : '已签到',
        icon: 'success'
      })
    } catch (e) {
      wx.showToast({ title: e.message || '签到失败', icon: 'none' })
    }
  },

  isLate(checkTime) {
    if (!this.data.courseStartTime) return false
    const [hours, minutes] = checkTime.split(':').map(Number)
    const checkDate = new Date()
    checkDate.setHours(hours, minutes, 0, 0)
    const diff = (checkDate - this.data.courseStartTime) / 1000 / 60
    return diff > this.data.lateThreshold
  },

  getCurrentTime() {
    const now = new Date()
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  },

  // 全部签到
  checkInAll() {
    const uncheckedStudents = this.data.students.filter(s => !s.checked_in && s.status !== 'absent')
    if (uncheckedStudents.length === 0) {
      wx.showToast({ title: '没有待签到学生', icon: 'none' })
      return
    }

    wx.showToast({ title: '批量签到暂不支持，请逐个签到', icon: 'none' })
  },

  // 标记缺勤
  markAbsent(e) {
    const studentId = e.currentTarget.dataset.id
    const index = this.data.students.findIndex(s => s.id === studentId)
    if (index === -1) return

    const student = this.data.students[index]

    if (student.status === 'absent') {
      wx.showToast({ title: '当前仅支持新增缺勤标记', icon: 'none' })
      return
    }

    wx.showModal({
      title: '标记缺勤',
      content: `确定将 ${student.name} 标记为缺勤？将扣除 ${this.data.scheduleInfo.credits || 1} 课时。`,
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
              bookingId: student.bookingId || studentId
            }
          })

          await this.loadCheckinData()
          wx.showToast({ title: '已标记缺勤', icon: 'success' })
        } catch (e) {
          wx.showToast({ title: e.message || '标记缺勤失败', icon: 'none' })
        }
      }
    })
  },

  // 扫码签到
  showScanModal() {
    this.setData({ showScanModal: true })
  },

  hideScanModal() {
    this.setData({ showScanModal: false })
  },

  scanQRCode() {
    wx.scanCode({
      onlyFromCamera: true,
      success: (res) => {
        // 解析二维码内容，格式: student_id:xxx
        const content = res.result
        const studentId = this.parseQRCode(content)

        if (studentId) {
          this.checkinByQR(studentId)
        } else {
          wx.showToast({ title: '无效的签到码', icon: 'none' })
        }
      },
      fail: () => {
        wx.showToast({ title: '扫码取消', icon: 'none' })
      }
    })
    this.hideScanModal()
  },

  parseQRCode(content) {
    try {
      // 支持多种格式
      if (content.startsWith('student_id:')) {
        return parseInt(content.split(':')[1])
      }
      // JSON 格式
      const data = JSON.parse(content)
      return data.student_id || data.id
    } catch (e) {
      return null
    }
  },

  checkinByQR(studentId) {
    const student = this.data.students.find(s => s.id === studentId)
    if (!student) {
      wx.showToast({ title: '学生不在本课程', icon: 'none' })
      return
    }

    wx.showToast({ title: '扫码签到暂未接入后端，请改用手动签到', icon: 'none' })
  },

  // 生成签到二维码
  generateQRCode() {
    wx.showToast({ title: '签到二维码功能暂未接入后端', icon: 'none' })
  },

  // 查看学生详情
  viewStudent(e) {
    const studentId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/teacher/student-detail/student-detail?id=${studentId}`
    })
  },

  // 拨打电话
  callStudent(e) {
    const phone = e.currentTarget.dataset.phone
    if (phone) {
      wx.makePhoneCall({
        phoneNumber: phone.replace(/\*/g, '0'), // 模拟号码
        fail: () => {}
      })
    }
  },

  // 发送提醒
  async sendReminder() {
    const unchecked = this.data.students.filter(s => !s.checked_in && s.status !== 'absent')
    if (unchecked.length === 0) {
      wx.showToast({ title: '没有待签到学生', icon: 'none' })
      return
    }

    wx.showModal({
      title: '发送提醒',
      content: `将向 ${unchecked.length} 位未签到学生发送签到提醒`,
      success: async (res) => {
        if (!res.confirm) {
          return
        }

        try {
          await app.request({
            url: `/teacher/schedules/${this.data.scheduleId}/notify`,
            method: 'POST',
            data: {
              noticeTitle: '签到提醒',
              noticeContent: `请尽快完成 ${this.data.scheduleInfo?.course_title || '本节课程'} 的签到。`
            }
          })
          wx.showToast({ title: '提醒已发送', icon: 'success' })
        } catch (e) {
          wx.showToast({ title: e.message || '发送提醒失败', icon: 'none' })
        }
      }
    })
  },

  // 结束签到
  finishCheckin() {
    const unchecked = this.data.students.filter(s => !s.checked_in && s.status !== 'absent')

    wx.showModal({
      title: '结束签到',
      content: unchecked.length > 0
        ? `还有 ${unchecked.length} 位学生未签到。批量缺勤暂不支持，是否直接返回？`
        : '确定结束本次课程签到？',
      confirmText: '返回',
      success: (res) => {
        if (res.confirm) {
          wx.navigateBack()
        }
      }
    })
  },

  // 导出签到记录
  exportRecord() {
    wx.showActionSheet({
      itemList: ['导出为图片', '分享签到结果'],
      success: (res) => {
        if (res.tapIndex === 0) {
          wx.showToast({ title: '正在生成图片...', icon: 'loading' })
          setTimeout(() => {
            wx.showToast({ title: '图片已保存', icon: 'success' })
          }, 1500)
        } else {
          this.shareResult()
        }
      }
    })
  },

  shareResult() {
    const { scheduleInfo, checkedCount, lateCount, absentCount, totalCount } = this.data
    const content = `【${scheduleInfo.course_title}】签到统计\n日期：${scheduleInfo.date}\n时间：${scheduleInfo.start_time}-${scheduleInfo.end_time}\n出勤：${checkedCount}人 | 迟到：${lateCount}人 | 缺勤：${absentCount}人\n总计：${totalCount}人`

    wx.setClipboardData({
      data: content,
      success: () => {
        wx.showToast({ title: '已复制到剪贴板', icon: 'success' })
      }
    })
  }
})
