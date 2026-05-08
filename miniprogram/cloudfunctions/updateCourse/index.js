const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  try {
    // 检查用户角色必须是 teacher 或 admin
    const userRes = await db.collection('users').where({
      openid: openid
    }).get()

    if (userRes.data.length === 0) {
      return { code: -1, message: '用户不存在' }
    }

    const user = userRes.data[0]
    if (user.role !== 'teacher' && user.role !== 'admin') {
      return { code: -1, message: '无权限操作' }
    }

    const { action, courseId, courseData } = event

    switch (action) {
      case 'create': {
        // 创建新课程
        if (!courseData) {
          return { code: -1, message: '缺少课程数据' }
        }

        const newCourse = {
          ...courseData,
          teacherId: openid,
          status: courseData.status || 'active',
          createTime: db.serverDate(),
          updateTime: db.serverDate()
        }

        const addRes = await db.collection('courses').add({
          data: newCourse
        })

        return {
          code: 0,
          data: {
            courseId: addRes._id,
            message: '课程创建成功'
          }
        }
      }

      case 'update': {
        // 更新课程
        if (!courseId) {
          return { code: -1, message: '缺少课程ID' }
        }
        if (!courseData) {
          return { code: -1, message: '缺少更新数据' }
        }

        // 验证课程归属（admin 可以操作所有课程）
        if (user.role !== 'admin') {
          const courseRes = await db.collection('courses').doc(courseId).get()
          if (courseRes.data.teacherId !== openid) {
            return { code: -1, message: '无权操作此课程' }
          }
        }

        const updateData = {
          ...courseData,
          updateTime: db.serverDate()
        }
        // 防止覆盖关键字段
        delete updateData._id
        delete updateData.openid
        delete updateData.teacherId
        delete updateData.createTime

        await db.collection('courses').doc(courseId).update({
          data: updateData
        })

        return {
          code: 0,
          data: {
            courseId,
            message: '课程更新成功'
          }
        }
      }

      case 'delete': {
        // 删除课程
        if (!courseId) {
          return { code: -1, message: '缺少课程ID' }
        }

        // 验证课程归属（admin 可以操作所有课程）
        if (user.role !== 'admin') {
          const courseRes = await db.collection('courses').doc(courseId).get()
          if (courseRes.data.teacherId !== openid) {
            return { code: -1, message: '无权操作此课程' }
          }
        }

        await db.collection('courses').doc(courseId).remove()

        return {
          code: 0,
          data: {
            courseId,
            message: '课程删除成功'
          }
        }
      }

      case 'toggleStatus': {
        // 切换课程状态
        if (!courseId) {
          return { code: -1, message: '缺少课程ID' }
        }

        const courseRes = await db.collection('courses').doc(courseId).get()
        const course = courseRes.data

        // 验证课程归属（admin 可以操作所有课程）
        if (user.role !== 'admin' && course.teacherId !== openid) {
          return { code: -1, message: '无权操作此课程' }
        }

        const newStatus = course.status === 'active' ? 'inactive' : 'active'

        await db.collection('courses').doc(courseId).update({
          data: {
            status: newStatus,
            updateTime: db.serverDate()
          }
        })

        return {
          code: 0,
          data: {
            courseId,
            oldStatus: course.status,
            newStatus,
            message: `课程状态已切换为${newStatus === 'active' ? '启用' : '停用'}`
          }
        }
      }

      default:
        return { code: -1, message: `未知操作: ${action}` }
    }
  } catch (err) {
    return { code: -1, message: err.message }
  }
}
