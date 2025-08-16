import { EventCategory, EventImportance } from './types';

export const CATEGORIES: EventCategory[] = ['شخصی', 'کاری', 'ملی', 'مذهبی'];
export const IMPORTANCE_LEVELS: EventImportance[] = ['خیلی مهم', 'مهم', 'معمولی'];

export const CATEGORY_COLORS: { [key in EventCategory]: string } = {
  'شخصی': 'blue',
  'کاری': 'primary',
  'ملی': 'green',
  'مذهبی': 'purple',
};

export const COLOR_OPTIONS = [
  { name: 'آبی', value: 'blue', bg: 'bg-blue-500', text: 'text-blue-500', lightBg: 'bg-blue-100 dark:bg-blue-900/30' },
  { name: 'قرمز اصلی', value: 'primary', bg: 'bg-primary', text: 'text-primary', lightBg: 'bg-red-100 dark:bg-red-900/30' },
  { name: 'سبز', value: 'green', bg: 'bg-green-500', text: 'text-green-500', lightBg: 'bg-green-100 dark:bg-green-900/30' },
  { name: 'بنفش', value: 'purple', bg: 'bg-purple-500', text: 'text-purple-500', lightBg: 'bg-purple-100 dark:bg-purple-900/30' },
  { name: 'قرمز', value: 'red', bg: 'bg-red-500', text: 'text-red-500', lightBg: 'bg-red-100 dark:bg-red-900/30' },
  { name: 'نارنجی', value: 'orange', bg: 'bg-orange-500', text: 'text-orange-500', lightBg: 'bg-orange-100 dark:bg-orange-900/30' },
];

export const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
];

export const WEEK_DAYS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];