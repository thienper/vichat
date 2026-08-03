// VieChat constants

export const APP_NAME = 'VieChat';
export const APP_TAGLINE = 'Unified Inbox & AI Sales Assistant';

// API
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// Pipeline stages
export const PIPELINE_STAGES = [
  { id: 'new', name: 'Mới', color: '#3B82F6' },
  { id: 'contacted', name: 'Đã liên hệ', color: '#8B5CF6' },
  { id: 'interested', name: 'Quan tâm', color: '#F59E0B' },
  { id: 'quoted', name: 'Đã báo giá', color: '#F97316' },
  { id: 'closed', name: 'Đã chốt', color: '#22C55E' },
  { id: 'lost', name: 'Mất', color: '#EF4444' },
] as const;

// Platforms
export const PLATFORMS = {
  zalo: { name: 'Zalo', color: '#2E7D32', bg: '#E8F5E9', icon: '💚' },
  fb_official: { name: 'Facebook', color: '#283593', bg: '#E8EAF6', icon: '💙' },
  fb_cookie: { name: 'Facebook (Cookie)', color: '#283593', bg: '#E8EAF6', icon: '💙' },
  telegram: { name: 'Telegram', color: '#1565C0', bg: '#E3F2FD', icon: '💎' },
} as const;

// Roles
export const ROLES = {
  admin: 'Super Admin',
  orgadmin: 'Org Admin',
  manager: 'Manager',
  staff: 'Staff',
} as const;

// AI Levels
export const AI_LEVELS = {
  L1: 'AI soạn — người duyệt',
  L2: 'AI tự gửi',
} as const;

// Packages
export const PACKAGES = [
  { id: 'trial', name: 'Trial', price: 0, duration: '14 ngày' },
  { id: 'starter', name: 'Starter', price: 299000, duration: '/tháng' },
  { id: 'pro', name: 'Pro', price: 699000, duration: '/tháng' },
  { id: 'enterprise', name: 'Enterprise', price: -1, duration: 'Liên hệ' },
] as const;
