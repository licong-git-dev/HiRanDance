// 云函数入口文件 - 用户登录
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const unionid = wxContext.UNIONID

  try {
    // action='refresh' 时查询当前用户信息，支持更新昵称头像
    if (event.action === 'refresh') {
      const existingUser = await db.collection('users').where({
        openid: openid
      }).get()

      if (existingUser.data.length === 0) {
        return { code: -1, message: '用户不存在' }
      }

      const u = existingUser.data[0]

      // 如果传入了 userInfo，同时更新昵称和头像
      if (event.userInfo) {
        const updateData = {}
        if (event.userInfo.nickName) updateData.nickname = event.userInfo.nickName
        if (event.userInfo.avatarUrl) updateData.avatar = event.userInfo.avatarUrl
        if (Object.keys(updateData).length > 0) {
          updateData.updatedAt = db.serverDate()
          await db.collection('users').doc(u._id).update({ data: updateData })
          // 合并更新后的值
          if (updateData.nickname) u.nickname = updateData.nickname
          if (updateData.avatar) u.avatar = updateData.avatar
        }
      }

      return {
        code: 0,
        message: 'success',
        data: {
          openid: openid,
          user: {
            id: u._id,
            nickname: u.nickname,
            avatar: u.avatar,
            phone: u.phone,
            role: u.role,
            balance: u.balance,
            points: u.points,
            membershipLevel: u.membershipLevel
          }
        }
      }
    }

    // 查询用户是否存在
    const userRes = await db.collection('users').where({
      openid: openid
    }).get()

    let user = null

    if (userRes.data.length === 0) {
      // 新用户，创建账号
      const newUser = {
        openid: openid,
        unionid: unionid || '',
        nickname: event.userInfo?.nickName || '舞蹈爱好者',
        avatar: event.userInfo?.avatarUrl || '',
        phone: '',
        role: 'student', // 默认学生角色
        balance: 2, // 新人赠送2课时
        points: 0,
        membershipLevel: '普通会员',
        membershipExpiry: null,
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      }

      const addRes = await db.collection('users').add({
        data: newUser
      })

      user = {
        _id: addRes._id,
        ...newUser
      }

      // 记录新人礼包
      await db.collection('credits_history').add({
        data: {
          userId: addRes._id,
          openid: openid,
          type: 'gift',
          amount: 2,
          balance: 2,
          title: '新人礼包',
          reason: '注册赠送',
          createdAt: db.serverDate()
        }
      })
    } else {
      // 老用户，更新登录时间
      user = userRes.data[0]
      await db.collection('users').doc(user._id).update({
        data: {
          updatedAt: db.serverDate(),
          nickname: event.userInfo?.nickName || user.nickname,
          avatar: event.userInfo?.avatarUrl || user.avatar
        }
      })
    }

    return {
      code: 0,
      message: 'success',
      data: {
        openid: openid,
        user: {
          id: user._id,
          nickname: user.nickname,
          avatar: user.avatar,
          phone: user.phone,
          role: user.role,
          balance: user.balance,
          points: user.points,
          membershipLevel: user.membershipLevel
        }
      }
    }
  } catch (err) {
    console.error('登录失败:', err)
    return {
      code: -1,
      message: err.message || '登录失败'
    }
  }
}
