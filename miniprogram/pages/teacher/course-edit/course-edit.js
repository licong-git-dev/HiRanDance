// pages/teacher/course-edit/course-edit.js
const app = getApp()

Page({
  data: {
    isEdit: false,
    scheduleId: null,
    courses: [{ title: '加载中...', icon: '💃', credits: 1 }],
    courseIndex: 0,
    scheduleData: {
      date: '',
      startTime: '10:00',
      endTime: '11:30',
      location: '舞蹈室A',
      maxCapacity: 20,
      repeatWeeks: 1
    },
    locations: [
      { value: '舞蹈室A', label: '舞蹈室A (大)' },
      { value: '舞蹈室B', label: '舞蹈室B (中)' },
      { value: '舞蹈室C', label: '舞蹈室C (小)' }
    ],
    locationIndex: 0,
    submitting: false,
    today: ''
  },

  onLoad(options) {
    if (!app.isTeacher()) {
      wx.showToast({ title: '无权限访问', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }

    const today = new Date()
    const tomorrow = new Date()
    tomorrow.setDate(today.getDate() + 1)

    this.setData({
      today: this.formatDate(today),
      'scheduleData.date': this.formatDate(tomorrow)
    })

    this.loadCourses()

    if (options.id) {
      this.setData({ isEdit: true, scheduleId: options.id })
      this.loadScheduleData(options.id)
    }
  },

  formatDate(date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  async loadCourses() {
    try {
      const result = await app.request({ url: '/courses', method: 'GET' })
      const courses = Array.isArray(result) ? result : (result.list || result.data || [])
      if (courses.length > 0) {
        this.setData({ courses })
      } else {
        this.setMockCourses()
      }
    } catch (e) {
      this.setMockCourses()
    }
  },

  setMockCourses() {
    this.setData({
      courses: [
        { id: 1, title: '燃脂 K-POP', icon: '💃', category: '成人', difficulty: '中等', credits: 1 },
        { id: 2, title: '少儿街舞 HipHop', icon: '🔥', category: '少儿', difficulty: '入门', credits: 1 },
        { id: 3, title: '爵士舞进阶', icon: '🎭', category: '成人', difficulty: '进阶', credits: 2 },
        { id: 4, title: '优雅芭蕾基础', icon: '🩰', category: '成人', difficulty: '入门', credits: 1 },
        { id: 5, title: '拉丁舞入门', icon: '💫', category: '成人', difficulty: '入门', credits: 1 }
      ]
    })
  },

  async loadScheduleData(id) {
    try {
      const schedule = await app.request({ url: `/schedules/${id}`, method: 'GET' })
      const courseIdx = this.data.courses.findIndex(c => c.id === (schedule.courseId || schedule.course_id))
      this.setData({
        courseIndex: courseIdx >= 0 ? courseIdx : 0,
        scheduleData: {
          date: schedule.date,
          startTime: (schedule.start_time || schedule.startTime || '10:00').slice(0, 5),
          endTime: (schedule.end_time || schedule.endTime || '11:30').slice(0, 5),
          location: schedule.location || '舞蹈室A',
          maxCapacity: schedule.max_capacity || schedule.maxCapacity || 20,
          repeatWeeks: 1
        },
        locationIndex: this.data.locations.findIndex(l => l.value === schedule.location) || 0
      })
    } catch (e) {
      // 保持默认值
    }
  },

  onCourseChange(e) {
    this.setData({ courseIndex: Number(e.detail.value) })
  },

  onDateChange(e) {
    this.setData({ 'scheduleData.date': e.detail.value })
  },

  onStartTimeChange(e) {
    this.setData({ 'scheduleData.startTime': e.detail.value })
    this.calcEndTime()
  },

  onEndTimeChange(e) {
    this.setData({ 'scheduleData.endTime': e.detail.value })
  },

  onLocationChange(e) {
    const index = Number(e.detail.value)
    this.setData({
      locationIndex: index,
      'scheduleData.location': this.data.locations[index].value
    })
  },

  onCapacityChange(e) {
    this.setData({ 'scheduleData.maxCapacity': e.detail.value })
  },

  onRepeatChange(e) {
    this.setData({ 'scheduleData.repeatWeeks': Number(e.currentTarget.dataset.value) })
  },

  calcEndTime() {
    const { startTime } = this.data.scheduleData
    const course = this.data.courses[this.data.courseIndex]
    const duration = course.duration || 90
    const [h, m] = startTime.split(':').map(Number)
    const total = h * 60 + m + duration
    const endH = Math.floor(total / 60) % 24
    const endM = total % 60
    this.setData({
      'scheduleData.endTime': `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`
    })
  },

  validateForm() {
    const { scheduleData, courses, courseIndex } = this.data
    if (!courses[courseIndex] || !courses[courseIndex].title || courses[courseIndex].title === '加载中...') {
      wx.showToast({ title: '请选择课程', icon: 'none' })
      return false
    }
    if (!scheduleData.date) {
      wx.showToast({ title: '请选择上课日期', icon: 'none' })
      return false
    }
    return true
  },

  async submitForm() {
    if (!this.validateForm()) return
    this.setData({ submitting: true })

    const { scheduleData, courses, courseIndex, isEdit, scheduleId } = this.data
    const course = courses[courseIndex]

    try {
      if (isEdit) {
        await app.request({
          url: `/schedules/${scheduleId}`,
          method: 'PUT',
          data: {
            date: scheduleData.date,
            start_time: scheduleData.startTime + ':00',
            end_time: scheduleData.endTime + ':00',
            location: scheduleData.location,
            max_capacity: scheduleData.maxCapacity
          }
        })
      } else {
        await app.request({
          url: '/teacher/courses',
          method: 'POST',
          data: {
            courseId: course.id,
            schedule: {
              date: scheduleData.date,
              start_time: scheduleData.startTime + ':00',
              end_time: scheduleData.endTime + ':00',
              location: scheduleData.location,
              max_capacity: scheduleData.maxCapacity,
              repeatWeeks: scheduleData.repeatWeeks
            }
          }
        })
      }

      wx.showToast({ title: isEdit ? '修改成功' : '排课成功', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 1500)
    } catch (e) {
      wx.showToast({ title: e.message || (isEdit ? '修改失败，请稍后重试' : '排课失败，请稍后重试'), icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  },

  cancel() {
    wx.navigateBack()
  }
})
