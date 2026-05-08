const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  try {
    // 检查用户角色必须是 admin
    const userRes = await db.collection('users').where({
      openid: openid
    }).get()

    if (userRes.data.length === 0) {
      return { code: -1, message: '用户不存在' }
    }

    const user = userRes.data[0]
    if (user.role !== 'admin') {
      return { code: -1, message: '无权限访问，仅管理员可用' }
    }

    // 统计总用户数
    const totalUsersRes = await db.collection('users').count()
    const totalUsers = totalUsersRes.total

    // 统计总老师数
    const totalTeachersRes = await db.collection('users').where({
      role: 'teacher'
    }).count()
    const totalTeachers = totalTeachersRes.total

    // 统计待处理订单数
    const pendingOrdersRes = await db.collection('orders').where({
      status: 'pending'
    }).count()
    const pendingOrders = pendingOrdersRes.total

    // 统计今日课程数（schedules 的 date 是 YYYY-MM-DD 字符串）
    const now = new Date()
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

    const todayCoursesRes = await db.collection('schedules').where({
      date: todayStr,
      status: 'active'
    }).count()
    const todayCourses = todayCoursesRes.total

    // 统计总收入（confirmed 状态的 price 之和）
    const confirmedOrdersRes = await db.collection('orders').where({
      status: 'confirmed'
    }).get()

    let totalIncome = 0
    confirmedOrdersRes.data.forEach(order => {
      totalIncome += order.price || 0
    })

    // 如果数据超过100条，需要分页获取
    if (confirmedOrdersRes.data.length < (await db.collection('orders').where({ status: 'confirmed' }).count()).total) {
      const totalCount = (await db.collection('orders').where({ status: 'confirmed' }).count()).total
      const batchSize = 100
      totalIncome = 0

      for (let i = 0; i < totalCount; i += batchSize) {
        const batchRes = await db.collection('orders').where({
          status: 'confirmed'
        }).skip(i).limit(batchSize).get()

        batchRes.data.forEach(order => {
          totalIncome += order.price || 0
        })
      }
    }

    return {
      code: 0,
      data: {
        totalUsers,
        totalTeachers,
        pendingOrders,
        todayCourses,
        totalIncome
      }
    }
  } catch (err) {
    return { code: -1, message: err.message }
  }
}
