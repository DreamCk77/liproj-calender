export type EventCategory = 'ملی' | 'مذهبی' | 'شخصی' | 'کاری';
export type EventImportance = 'خیلی مهم' | 'مهم' | 'معمولی';
export type CalendarFilter = 'none' | 'important' | 'very-important';

export interface ImportantDay {
  id: string;
  date: string; // YYYY-MM-DD in Jalali
  title: string;
  description?: string;
  category: EventCategory;
  color: string;
  repeatsAnnually: boolean;
  importance?: EventImportance;
}

export interface JalaliDate {
  jy: number;
  jm: number;
  jd: number;
}

export interface GregorianDate {
  gy: number;
  gm: number;
  gd: number;
}

export interface UpdateStatus {
  message: string;
  downloaded?: boolean;
  isError?: boolean;
  autoClose?: boolean;
  progress?: number;
}
