import type { PlaceCategory } from '../types';

export const CATEGORY_META: Record<
  PlaceCategory,
  {
    emoji: string;
    label: string;
    pluralLabel: string;
    fallbackImage: string;
    accentBg: string;
    accentText: string;
  }
> = {
  Cafe: {
    emoji: '☕️',
    label: 'Cafe',
    pluralLabel: 'Cafes',
    fallbackImage: '',
    accentBg: 'bg-terracotta-light',
    accentText: 'text-terracotta',
  },
  Food: {
    emoji: '🍝',
    label: 'Food',
    pluralLabel: 'Food',
    fallbackImage: '',
    accentBg: 'bg-goldenrod-light',
    accentText: 'text-[#9A7410]',
  },
  Stay: {
    emoji: '🏨',
    label: 'Stay',
    pluralLabel: 'Stays',
    fallbackImage: '',
    accentBg: 'bg-sage-light',
    accentText: 'text-sage-dark',
  },
  Shopping: {
    emoji: '🛍️',
    label: 'Shopping',
    pluralLabel: 'Shopping',
    fallbackImage: '',
    accentBg: 'bg-stone-100',
    accentText: 'text-ink',
  },
};

export const REMINDER_OPTIONS = [
  { id: 'sat', label: 'This Sat', time: '11:00 AM', fullLabel: 'Going this Saturday, 11:00 AM' },
  { id: 'fri', label: 'Next Fri', time: '7:30 PM', fullLabel: 'Next Friday, 7:30 PM' },
  { id: 'wkd', label: 'Dinner', time: '7:30 PM', fullLabel: 'Reservation at 7:30 PM' },
];

export const FREE_MONTHLY_SAVES_LIMIT = 15;
