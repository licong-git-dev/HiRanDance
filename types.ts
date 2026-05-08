export enum UserRole {
  GUEST = 'GUEST',
  MEMBER = 'MEMBER',
  ADMIN = 'ADMIN'
}

export enum CourseCategory {
  ALL = 'ALL',
  YOUTH = 'YOUTH',
  ADULT = 'ADULT',
  SENIOR = 'SENIOR'
}

export interface Course {
  id: string;
  title: string;
  instructor: string;
  category: CourseCategory;
  tags: string[];
  imageUrl: string;
  price: number;
  time: string;
  difficulty: 'Entry' | 'Intermediate' | 'Advanced';
}

export interface MembershipCard {
  id: string;
  name: string;
  type: 'Count' | 'Time';
  price: number;
  originalPrice: number;
  credits?: number; // For count cards
  durationMonths?: number; // For time cards
  benefits: string[];
  color: string;
}

export interface User {
  id: string;
  name: string;
  avatar: string;
  role: UserRole;
  balance: number; // Class credits
  points: number;
  membershipLevel: string;
}