// 云函数 - 获取课程列表
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const { courseId, category, keyword, page = 1, limit = 20, includeInactive = false } = event

  try {
    if (includeInactive) {
      const wxContext = cloud.getWXContext()
      const adminRes = await db.collection('users').where({
        openid: wxContext.OPENID,
        role: 'admin'
      }).get()

      if (adminRes.data.length === 0) {
        return { code: -1, message: '无权限查看停用课程' }
      }
    }

    // 如果传入 courseId，返回单条课程详情
    if (courseId) {
      const courseRes = await db.collection('courses').doc(courseId).get()
      return {
        code: 0,
        data: courseRes.data
      }
    }

    let whereCondition = includeInactive ? {} : {
      status: 'active'
    }

    // 分类筛选
    if (category) {
      whereCondition.category = category
    }

    // 关键字模糊搜索（转义特殊字符防止正则注入）
    if (keyword) {
      const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      whereCondition.title = db.RegExp({
        regexp: escaped,
        options: 'i'
      })
    }

    let query = db.collection('courses').where(whereCondition)

    // 获取课程列表
    const coursesRes = await query
      .orderBy('createdAt', 'desc')
      .skip((page - 1) * limit)
      .limit(limit)
      .get()

    // 获取总数
    const countRes = await query.count()

    return {
      code: 0,
      data: {
        list: coursesRes.data,
        total: countRes.total,
        page: page,
        hasMore: page * limit < countRes.total
      }
    }
  } catch (err) {
    console.error('获取课程失败:', err)
    return { code: -1, message: err.message }
  }
}
