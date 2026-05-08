// pages/admin/courses/courses.js
const app = getApp()

Page({
  data: {
    courses: [],
    loading: true
  },

  onLoad() {
    if (!app.isAdmin()) {
      wx.showToast({ title: '仅管理员可访问', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }
    this.loadCourses()
  },

  onShow() {
    // 每次显示时刷新数据
    this.loadCourses()
  },

  normalizeCourse(course) {
    return {
      id: course._id,
      title: course.title,
      instructor: course.teacherName || course.instructor || '',
      category: course.category || '',
      price: course.price || 0,
      bookings: course.bookings || 0,
      status: course.status === 'inactive' ? 'paused' : (course.status || 'active')
    }
  },

  async loadCourses() {
    try {
      this.setData({ loading: true })
      const result = await app.request({
        url: '/admin/courses',
        method: 'GET'
      })
      const courses = (result.list || []).map(course => this.normalizeCourse(course))
      this.setData({ courses, loading: false })
    } catch (e) {
      this.loadMockData()
    }
  },

  loadMockData() {
    this.setData({
      courses: [
        { id: 1, title: '燃脂 K-POP', instructor: 'Lisa T.', category: '成人', price: 120, bookings: 156, status: 'active' },
        { id: 2, title: '少儿街舞 HipHop', instructor: 'Jay Z.', category: '少儿', price: 150, bookings: 89, status: 'active' },
        { id: 3, title: '优雅体态·中国舞', instructor: '王老师', category: '中老年', price: 80, bookings: 67, status: 'active' },
        { id: 4, title: '爵士舞进阶班', instructor: 'Lisa T.', category: '成人', price: 150, bookings: 45, status: 'paused' }
      ],
      loading: false
    })
  },

  editCourse(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/teacher/course-edit/course-edit?id=${id}`
    })
  },

  async toggleStatus(e) {
    const id = e.currentTarget.dataset.id
    const course = this.data.courses.find(c => c.id === id)
    if (!course) return

    const newStatus = course.status === 'active' ? 'paused' : 'active'
    const statusText = newStatus === 'active' ? '恢复' : '暂停'

    wx.showModal({
      title: '确认操作',
      content: `确定要${statusText}该课程吗？`,
      success: async (res) => {
        if (!res.confirm) return

        try {
          await app.request({
            url: `/admin/courses/${id}/status`,
            method: 'PUT',
            data: { status: newStatus }
          })
          wx.showToast({ title: '状态已更新', icon: 'success' })
          this.loadCourses()
        } catch (e) {
          wx.showToast({ title: e.message || '状态更新失败，请稍后重试', icon: 'none' })
        }
      }
    })
  },

  async deleteCourse(e) {
    const id = e.currentTarget.dataset.id
    const course = this.data.courses.find(c => c.id === id)
    if (!course) return

    wx.showModal({
      title: '删除课程',
      content: `确定要删除「${course.title}」吗？此操作不可恢复。`,
      confirmColor: '#ff4444',
      success: async (res) => {
        if (!res.confirm) return

        try {
          await app.request({
            url: `/admin/courses/${id}`,
            method: 'DELETE'
          })
          wx.showToast({ title: '删除成功', icon: 'success' })
          this.loadCourses()
        } catch (e) {
          wx.showToast({ title: e.message || '删除失败，请稍后重试', icon: 'none' })
        }
      }
    })
  },

  addCourse() {
    wx.navigateTo({
      url: '/pages/teacher/course-edit/course-edit'
    })
  }
})
