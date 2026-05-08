// 云函数 - 获取用户列表（管理员）
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const { action, userId, role, keyword, page = 1, limit = 20 } = event

  try {
    // 验证管理员权限
    const adminRes = await db.collection('users').where({
      openid: openid,
      role: 'admin'
    }).get()

    if (adminRes.data.length === 0) {
      return { code: -1, message: '无权限操作' }
    }

    // 删除用户
    if (action === 'delete' && userId) {
      const userDoc = await db.collection('users').doc(userId).get()
      if (!userDoc.data) {
        return { code: -1, message: '用户不存在' }
      }
      if (userDoc.data.role === 'admin') {
        return { code: -1, message: '管理员账号不能通过用户列表删除' }
      }

      await db.collection('users').doc(userId).remove()
      return {
        code: 0,
        message: '用户已删除'
      }
    }

    // 获取单个用户详情
    if (action === 'getDetail' && userId) {
      const userDoc = await db.collection('users').doc(userId).get()
      if (!userDoc.data) {
        return { code: -1, message: '用户不存在' }
      }
      const u = userDoc.data

      // 获取预约记录
      const bookingsRes = await db.collection('bookings').where({
        userId: userId
      }).orderBy('createdAt', 'desc').limit(20).get()

      // 获取课时历史
      const creditsRes = await db.collection('credits_history').where({
        userId: userId
      }).orderBy('createdAt', 'desc').limit(20).get()

      return {
        code: 0,
        data: {
          user: {
            _id: u._id,
            nickname: u.nickname,
            avatar: u.avatar,
            phone: u.phone || '',
            role: u.role,
            balance: u.balance || 0,
            points: u.points || 0,
            membershipLevel: u.membershipLevel || '',
            createdAt: u.createdAt
          },
          bookings: bookingsRes.data,
          creditsHistory: creditsRes.data
        }
      }
    }

    // 更新用户信息
    if (action === 'updateUser' && userId) {
      const updateData = {}
      const { nickname, role: newRole, balance } = event.data || event

      if (nickname !== undefined) updateData.nickname = nickname
      if (newRole !== undefined && ['student', 'teacher', 'admin'].includes(newRole)) {
        const targetUserRes = await db.collection('users').doc(userId).get()
        if (!targetUserRes.data) {
          return { code: -1, message: '用户不存在' }
        }
        if (targetUserRes.data.role === 'admin' && newRole !== 'admin') {
          return { code: -1, message: '管理员账号不能通过用户列表降级' }
        }
        updateData.role = newRole
      }
      if (balance !== undefined && typeof balance === 'number' && balance >= 0) {
        updateData.balance = balance
      }

      if (Object.keys(updateData).length === 0) {
        return { code: -1, message: '没有需要更新的字段' }
      }

      updateData.updatedAt = db.serverDate()

      await db.collection('users').doc(userId).update({
        data: updateData
      })

      return {
        code: 0,
        message: '用户信息已更新',
        data: updateData
      }
    }

    // 创建教师账号
    if (action === 'createTeacher') {
      const { nickname, phone, avatar } = event
      const newTeacher = {
        openid: '',
        unionid: '',
        nickname: nickname || '新教师',
        avatar: avatar || '',
        phone: phone || '',
        role: 'teacher',
        balance: 0,
        points: 0,
        membershipLevel: '教师',
        membershipExpiry: null,
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      }

      const addRes = await db.collection('users').add({
        data: newTeacher
      })

      return {
        code: 0,
        message: '教师账号创建成功',
        data: {
          _id: addRes._id,
          ...newTeacher
        }
      }
    }

    let query = {}

    // 角色筛选
    if (role) {
      query.role = role
    }

    // 关键字模糊搜索 nickname（转义特殊字符防止正则注入）
    if (keyword) {
      const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      query.nickname = db.RegExp({
        regexp: escaped,
        options: 'i'
      })
    }

    // 获取用户列表
    const usersRes = await db.collection('users')
      .where(query)
      .orderBy('createdAt', 'desc')
      .skip((page - 1) * limit)
      .limit(limit)
      .get()

    const countRes = await db.collection('users').where(query).count()

    // 隐藏敏感信息
    const users = usersRes.data.map(user => ({
      _id: user._id,
      nickname: user.nickname,
      avatar: user.avatar,
      phone: user.phone ? user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : '',
      role: user.role,
      balance: user.balance,
      points: user.points,
      membershipLevel: user.membershipLevel,
      createdAt: user.createdAt
    }))

    return {
      code: 0,
      data: {
        list: users,
        total: countRes.total,
        page: page,
        hasMore: page * limit < countRes.total
      }
    }
  } catch (err) {
    console.error('获取用户列表失败:', err)
    return { code: -1, message: err.message }
  }
}
