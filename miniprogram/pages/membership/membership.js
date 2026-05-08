// pages/membership/membership.js
const app = getApp()

Page({
  data: {
    packages: [
      {
        id: 1,
        name: '新人体验卡',
        icon: '💎',
        credits: 2,
        tagText: '新人首选',
        highlight: false,
        benefits_list: ['任选2节精品课程', '专业导师指导', '不限舞种体验']
      },
      {
        id: 2,
        name: '精品课时包',
        icon: '🌟',
        credits: 10,
        tagText: '性价比',
        highlight: true,
        benefits_list: ['10节课灵活安排', '全舞种自由选', '有效期180天']
      },
      {
        id: 3,
        name: '燃舞·季度卡',
        icon: '🔥',
        credits: 30,
        tagText: '热门推荐',
        highlight: false,
        benefits_list: ['30节课随心预约', '优先约课权益', '节日活动邀请']
      },
      {
        id: 4,
        name: '至尊·年卡',
        icon: '👑',
        credits: 120,
        tagText: '尊享权益',
        highlight: false,
        benefits_list: ['120节课全年畅学', '1对1私教体验', '专属生日礼遇']
      }
    ]
  },

  onLoad() {},

  onShow() {},

  // 拨打电话
  callPhone() {
    wx.makePhoneCall({
      phoneNumber: '18908689819'
    })
  },

  // 复制地址
  copyAddress() {
    wx.setClipboardData({
      data: '鄂州市燕矶二期安置小区A2-5栋7号商铺',
      success: () => {
        wx.showToast({ title: '地址已复制', icon: 'success' })
      }
    })
  }
})
