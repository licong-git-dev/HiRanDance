// 云函数 - 获取课时套餐列表
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  try {
    // 获取有效的套餐
    const packagesRes = await db.collection('packages')
      .where({
        status: 'active'
      })
      .orderBy('price', 'asc')
      .get()

    return {
      code: 0,
      data: {
        packages: packagesRes.data
      }
    }
  } catch (err) {
    console.error('获取套餐失败:', err)
    return { code: -1, message: err.message }
  }
}
