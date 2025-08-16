
import { JalaliDate, GregorianDate } from '../types';

/*
  This code is based on the 'jalaali-js' library by Behrang Noroozinia.
  Licensed under the MIT license.
  Original source: https://github.com/jalaali/jalaali-js
*/

function div(a: number, b: number): number {
  return Math.floor(a / b);
}

const G_DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const J_DAYS_IN_MONTH = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];

export function toJalaali(g_y: number, g_m: number, g_d: number): JalaliDate {
  const gy = g_y - 1600;
  const gm = g_m - 1;
  const gd = g_d - 1;

  let gDayNo = 365 * gy + div(gy + 3, 4) - div(gy + 99, 100) + div(gy + 399, 400);

  for (let i = 0; i < gm; ++i) {
    gDayNo += G_DAYS_IN_MONTH[i];
  }
  if (gm > 1 && ((gy % 4 === 0 && gy % 100 !== 0) || (gy % 400 === 0))) {
    gDayNo++;
  }
  gDayNo += gd;

  let jDayNo = gDayNo - 79;

  const jNp = div(jDayNo, 12053);
  jDayNo %= 12053;

  let jy = 979 + 33 * jNp + 4 * div(jDayNo, 1461);
  jDayNo %= 1461;

  if (jDayNo >= 366) {
    jy += div(jDayNo - 1, 365);
    jDayNo = (jDayNo - 1) % 365;
  }

  let i;
  for (i = 0; i < 11 && jDayNo >= J_DAYS_IN_MONTH[i]; ++i) {
    jDayNo -= J_DAYS_IN_MONTH[i];
  }
  const jm = i + 1;
  const jd = jDayNo + 1;

  return { jy, jm, jd };
}

export function toGregorian(j_y: number, j_m: number, j_d: number): GregorianDate {
  const jy = j_y - 979;
  const jm = j_m - 1;
  const jd = j_d - 1;

  let jDayNo = 365 * jy + div(jy, 33) * 8 + div(((jy % 33) + 3), 4);
  for (let i = 0; i < jm; ++i) {
    jDayNo += J_DAYS_IN_MONTH[i];
  }

  jDayNo += jd;

  let gDayNo = jDayNo + 79;

  let gy = 1600 + 400 * div(gDayNo, 146097);
  gDayNo %= 146097;

  let leap = true;
  if (gDayNo >= 36525) {
    gDayNo--;
    gy += 100 * div(gDayNo, 36524);
    gDayNo %= 36524;

    if (gDayNo >= 365) {
      gDayNo++;
    } else {
      leap = false;
    }
  }

  gy += 4 * div(gDayNo, 1461);
  gDayNo %= 1461;

  if (gDayNo >= 366) {
    leap = false;
    gDayNo--;
    gy += div(gDayNo, 365);
    gDayNo %= 365;
  }

  let i;
  for (i = 0; gDayNo >= G_DAYS_IN_MONTH[i] + (i === 1 && leap ? 1 : 0); i++) {
    gDayNo -= G_DAYS_IN_MONTH[i] + (i === 1 && leap ? 1 : 0);
  }
  const gm = i + 1;
  const gd = gDayNo + 1;

  return { gy, gm, gd };
}

export function isLeapJalaaliYear(jy: number): boolean {
  return (((((jy - 474) % 2820) + 474) + 38) * 682) % 2816 < 682;
}

export function jalaaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  if (isLeapJalaaliYear(jy)) return 30;
  return 29;
}

export function getDayOfWeek(date: Date): number {
  // Saturday is 0, Friday is 6 in Persian calendar
  return (date.getDay() + 1) % 7;
}

export const toPersianNumber = (n: number | string): string => {
  const farsiDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return n.toString().replace(/\d/g, (x) => farsiDigits[parseInt(x)]);
};

export const jalaliToString = (jd: JalaliDate): string => {
    return `${jd.jy}-${String(jd.jm).padStart(2, '0')}-${String(jd.jd).padStart(2, '0')}`;
};

export const stringToJalali = (dateString: string): JalaliDate => {
    const [jy, jm, jd] = dateString.split('-').map(Number);
    return { jy, jm, jd };
};
