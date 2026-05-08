import { Course, CourseCategory, MembershipCard, User, UserRole } from './types';

export const MOCK_USER: User = {
  id: 'u1',
  name: '舞者_小美',
  avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80',
  role: UserRole.MEMBER,
  balance: 12,
  points: 450,
  membershipLevel: 'Gold VIP'
};

export const COURSES: Course[] = [
  {
    id: 'c1',
    title: '燃脂 K-POP (BlackPink Style)',
    instructor: 'Lisa T.',
    category: CourseCategory.ADULT,
    tags: ['流行', '燃脂', '零基础'],
    imageUrl: 'https://images.unsplash.com/photo-1621976498727-9e5d95e0921f?auto=format&fit=crop&w=600&q=80',
    price: 120,
    time: '19:00 - 20:30',
    difficulty: 'Entry'
  },
  {
    id: 'c2',
    title: '少儿街舞 HipHop 启蒙',
    instructor: 'Jay Z.',
    category: CourseCategory.YOUTH,
    tags: ['节奏感', '自信', '考级'],
    imageUrl: 'https://images.unsplash.com/photo-1518834107812-67b0b7c58434?auto=format&fit=crop&w=600&q=80',
    price: 150,
    time: '16:30 - 18:00',
    difficulty: 'Entry'
  },
  {
    id: 'c3',
    title: '优雅体态·中国舞',
    instructor: 'Master Wang',
    category: CourseCategory.SENIOR,
    tags: ['身韵', '气质', '健康'],
    imageUrl: 'https://images.unsplash.com/photo-1516515429572-1b601630c775?auto=format&fit=crop&w=600&q=80',
    price: 80,
    time: '09:00 - 10:30',
    difficulty: 'Intermediate'
  },
  {
    id: 'c4',
    title: '高阶 Urban Choreography',
    instructor: 'Sean',
    category: CourseCategory.ADULT,
    tags: ['编舞', '控制', '力量'],
    imageUrl: 'https://images.unsplash.com/photo-1524594152303-9fd13543fe6e?auto=format&fit=crop&w=600&q=80',
    price: 180,
    time: '20:45 - 22:15',
    difficulty: 'Advanced'
  },
  {
    id: 'c5',
    title: 'Jazz Funk 爵士放克',
    instructor: 'Mia',
    category: CourseCategory.ADULT,
    tags: ['性感', '线条', '表现力'],
    imageUrl: 'https://images.unsplash.com/photo-1460723237483-7a6dc9d0b212?auto=format&fit=crop&w=600&q=80',
    price: 130,
    time: '18:30 - 20:00',
    difficulty: 'Intermediate'
  }
];

export const MEMBERSHIPS: MembershipCard[] = [
  {
    id: 'm1',
    name: '体验次卡',
    type: 'Count',
    price: 99,
    originalPrice: 240,
    credits: 2,
    benefits: ['全场通用', '有效期30天'],
    color: 'from-blue-400 to-cyan-300'
  },
  {
    id: 'm2',
    name: '燃舞·季卡',
    type: 'Time',
    price: 1888,
    originalPrice: 2588,
    durationMonths: 3,
    benefits: ['无限畅跳', '送周边T恤', '优先约课'],
    color: 'from-pink-500 to-rose-400'
  },
  {
    id: 'm3',
    name: '至尊·黑金年卡',
    type: 'Time',
    price: 5888,
    originalPrice: 8888,
    durationMonths: 12,
    benefits: ['全门店通用', '1对1私教2节', '专属储物柜', '生日好礼'],
    color: 'from-yellow-400 to-amber-600'
  }
];

export const APP_NAME = "Hi~燃舞舞";