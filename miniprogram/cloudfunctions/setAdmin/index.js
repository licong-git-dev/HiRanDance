// 云函数 - 设置管理员（首次使用时调用）
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  // 管理员密钥必须由部署环境提供
  const ADMIN_SECRET = process.env.ADMIN_SECRET

  if (!ADMIN_SECRET) {
    return { code: -1, message: '管理员密钥未配置' }
  }

  const { secret } = event

  // 验证密钥
  if (secret !== ADMIN_SECRET) {
    return { code: -1, message: '密钥错误' }
  }

  try {
    const adminCount = await db.collection('users').where({ role: 'admin' }).count()
    if (adminCount.total > 0) {
      const currentAdminRes = await db.collection('users').where({
        openid,
        role: 'admin'
      }).get()

      if (currentAdminRes.data.length === 0) {
        return { code: -1, message: '管理员已初始化，请由现有管理员授权' }
      }
    }

    // 检查用户是否存在
    const userRes = await db.collection('users').where({
      openid: openid
    }).get()

    if (userRes.data.length === 0) {
      // 用户不存在，创建管理员账号
      await db.collection('users').add({
        data: {
          openid: openid,
          nickname: '管理员',
          avatar: '',
          phone: '',
          role: 'admin',
          balance: 999,
          points: 0,
          membershipLevel: '超级管理员',
          createdAt: db.serverDate(),
          updatedAt: db.serverDate()
        }
      })

      return {
        code: 0,
        message: '管理员账号创建成功'
      }
    } else {
      // 用户存在，升级为管理员
      await db.collection('users').where({
        openid: openid
      }).update({
        data: {
          role: 'admin',
          membershipLevel: '超级管理员',
          updatedAt: db.serverDate()
        }
      })

      return {
        code: 0,
        message: '已升级为管理员'
      }
    }
  } catch (err) {
    console.error('设置管理员失败:', err)
    return { code: -1, message: err.message }
  }
}
