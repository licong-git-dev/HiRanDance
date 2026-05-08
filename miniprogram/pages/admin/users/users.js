// pages/admin/users/users.js
const app = getApp()

Page({
  data: {
    activeTab: 'students',
    students: [],
    teachers: [],
    filteredStudents: [],
    filteredTeachers: [],
    loading: true,
    searchKeyword: '',
    // 编辑弹窗
    showEditModal: false,
    editingUser: null,
    editingType: '',
    editForm: {
      name: '',
      role: 'student',
      balance: 0
    },
    roleOptions: ['student', 'teacher', 'admin'],
    roleLabels: ['学生', '老师', '管理员']
  },

  onLoad() {
    if (!app.isAdmin()) {
      wx.showToast({ title: '仅管理员可访问', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }
    this.loadUsers()
  },

  onShow() {
    // 每次显示时刷新数据
    this.loadUsers()
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ activeTab: tab })
    this.filterUsers()
  },

  normalizeUser(user) {
    return {
      id: user._id,
      name: user.nickname || '未命名用户',
      phone: user.phone || '',
      balance: user.balance || 0,
      role: user.role,
      vip: !!user.membershipLevel,
      created: user.createdAt || '',
      courses: user.courses || 0,
      income: user.income || 0
    }
  },

  async loadUsers() {
    try {
      this.setData({ loading: true })
      const result = await app.request({
        url: '/admin/users',
        method: 'GET'
      })
      const list = result.list || []
      const students = list
        .filter(user => user.role === 'student')
        .map(user => this.normalizeUser(user))
      const teachers = list
        .filter(user => user.role === 'teacher' || user.role === 'admin')
        .map(user => this.normalizeUser(user))

      this.setData({
        students,
        teachers,
        loading: false
      })
      this.filterUsers()
    } catch (e) {
      this.loadMockData()
    }
  },

  loadMockData() {
    const students = [
      { id: 1, name: '张小美', phone: '138****1234', balance: 8, vip: true, created: '2024-10-15' },
      { id: 2, name: '李芳芳', phone: '139****5678', balance: 15, vip: true, created: '2024-09-20' },
      { id: 3, name: '王琳琳', phone: '136****9012', balance: 3, vip: false, created: '2024-11-01' }
    ]
    const teachers = [
      { id: 1, name: 'Lisa T.', phone: '135****1111', courses: 5, income: 12800 },
      { id: 2, name: 'Jay Z.', phone: '136****2222', courses: 3, income: 8600 },
      { id: 3, name: '王老师', phone: '137****3333', courses: 4, income: 9200 }
    ]
    this.setData({
      students,
      teachers,
      filteredStudents: students,
      filteredTeachers: teachers,
      loading: false
    })
  },

  onSearch(e) {
    this.setData({ searchKeyword: e.detail.value })
    this.filterUsers()
  },

  filterUsers() {
    const keyword = this.data.searchKeyword.toLowerCase()
    if (!keyword) {
      this.setData({
        filteredStudents: this.data.students,
        filteredTeachers: this.data.teachers
      })
      return
    }

    const filteredStudents = this.data.students.filter(s =>
      s.name.toLowerCase().includes(keyword) ||
      s.phone.includes(keyword)
    )
    const filteredTeachers = this.data.teachers.filter(t =>
      t.name.toLowerCase().includes(keyword) ||
      t.phone.includes(keyword)
    )

    this.setData({ filteredStudents, filteredTeachers })
  },

  viewUser(e) {
    const userId = e.currentTarget.dataset.id
    const userType = this.data.activeTab === 'students' ? 'student' : 'teacher'
    wx.showActionSheet({
      itemList: ['查看详情', '编辑信息', '删除用户'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.showUserDetail(userId, userType)
        } else if (res.tapIndex === 1) {
          this.editUser(userId, userType)
        } else if (res.tapIndex === 2) {
          this.deleteUser(userId, userType)
        }
      }
    })
  },

  showUserDetail(userId, userType) {
    const users = userType === 'student' ? this.data.students : this.data.teachers
    const user = users.find(u => u.id === userId)
    if (!user) return

    let content = userType === 'student'
      ? `姓名: ${user.name}\n电话: ${user.phone}\n余额: ${user.balance}课时\nVIP: ${user.vip ? '是' : '否'}\n注册时间: ${user.created}`
      : `姓名: ${user.name}\n电话: ${user.phone}\n课程数: ${user.courses}\n总收入: ¥${user.income}`

    wx.showModal({
      title: '用户详情',
      content,
      showCancel: false
    })
  },

  editUser(userId, userType) {
    const users = userType === 'student' ? this.data.students : this.data.teachers
    const user = users.find(u => u.id === userId)
    if (!user) return

    this.setData({
      showEditModal: true,
      editingUser: user,
      editingType: userType,
      editForm: {
        name: user.name || '',
        role: user.role || userType,
        balance: user.balance || 0
      }
    })
  },

  closeEditModal() {
    this.setData({
      showEditModal: false,
      editingUser: null,
      editingType: ''
    })
  },

  onEditName(e) {
    this.setData({ 'editForm.name': e.detail.value })
  },

  onEditRole(e) {
    const index = e.detail.value
    this.setData({ 'editForm.role': this.data.roleOptions[index] })
  },

  onEditBalance(e) {
    this.setData({ 'editForm.balance': Number(e.detail.value) || 0 })
  },

  async saveEdit() {
    const { editingUser, editingType, editForm } = this.data
    if (!editForm.name) {
      wx.showToast({ title: '请输入姓名', icon: 'none' })
      return
    }

    try {
      await app.callFunction('getUsers', {
        action: 'updateUser',
        userId: editingUser.id,
        data: {
          nickname: editForm.name.trim(),
          role: editForm.role,
          balance: editForm.balance
        }
      })
      wx.showToast({ title: '保存成功', icon: 'success' })
      this.closeEditModal()
      this.loadUsers()
    } catch (e) {
      wx.showToast({ title: e.message || '保存失败，请稍后重试', icon: 'none' })
    }
  },

  async deleteUser(userId, userType) {
    const confirmed = await new Promise(resolve => {
      wx.showModal({
        title: '确认删除',
        content: '确定要删除该用户吗？此操作不可恢复',
        success: (res) => resolve(res.confirm)
      })
    })

    if (!confirmed) return

    try {
      await app.request({
        url: `/admin/users/${userId}`,
        method: 'DELETE'
      })
      wx.showToast({ title: '删除成功', icon: 'success' })
      this.loadUsers()
    } catch (e) {
      wx.showToast({ title: e.message || '删除失败，请稍后重试', icon: 'none' })
    }
  },

  addTeacher() {
    wx.showModal({
      title: '添加教师',
      content: '请输入教师姓名',
      editable: true,
      placeholderText: '请输入姓名',
      success: (res) => {
        if (res.confirm && res.content) {
          this.createTeacher(res.content)
        }
      }
    })
  },

  async createTeacher(name) {
    try {
      await app.request({
        url: '/admin/teachers',
        method: 'POST',
        data: { nickname: name.trim() }
      })
      wx.showToast({ title: '添加成功', icon: 'success' })
      this.loadUsers()
    } catch (e) {
      wx.showToast({ title: e.message || '添加失败，请稍后重试', icon: 'none' })
    }
  }
})
