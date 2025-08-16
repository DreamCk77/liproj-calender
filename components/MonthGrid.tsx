




import React from 'react';
import { ImportantDay, JalaliDate } from '../types';
import { WEEK_DAYS, COLOR_OPTIONS } from '../constants';
import { toJalaali, getDayOfWeek, jalaaliMonthLength, toPersianNumber, toGregorian, jalaliToString } from '../services/dateUtils';
import { PaintBrushIcon } from './icons';

interface MonthGridProps {
  monthDate: Date;
  events: ImportantDay[];
  dayColors: { [date: string]: string };
  onDayClick: (date: JalaliDate) => void;
  onEventClick: (event: ImportantDay) => void;
  onDayColorChange: (date: string) => void;
  highlightJalaliDate: JalaliDate | null;
}

interface CalendarDay {
  jalali: JalaliDate;
  gregorian: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  events: ImportantDay[];
}

const MonthGrid: React.FC<MonthGridProps> = ({ monthDate, events, dayColors, onDayClick, onEventClick, onDayColorChange, highlightJalaliDate }) => {
  const todayJalali = toJalaali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate());
  const currentJalali = toJalaali(monthDate.getFullYear(), monthDate.getMonth() + 1, monthDate.getDate());
  
  const { jy, jm } = currentJalali;

  const generateMonthDays = (): CalendarDay[] => {
    const monthDays: CalendarDay[] = [];
    const monthLength = jalaaliMonthLength(jy, jm);
    const firstDayOfMonthGregorian = toGregorian(jy, jm, 1);
    const firstDayOfWeek = getDayOfWeek(new Date(firstDayOfMonthGregorian.gy, firstDayOfMonthGregorian.gm - 1, firstDayOfMonthGregorian.gd));
    
    // Previous month's days
    const prevMonth = jm === 1 ? { jy: jy - 1, jm: 12 } : { jy, jm: jm - 1 };
    const prevMonthLength = jalaaliMonthLength(prevMonth.jy, prevMonth.jm);
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const jd = prevMonthLength - i;
      const jDate = { jy: prevMonth.jy, jm: prevMonth.jm, jd };
      const gDateInfo = toGregorian(jDate.jy, jDate.jm, jDate.jd);
      monthDays.push({
        jalali: jDate,
        gregorian: new Date(gDateInfo.gy, gDateInfo.gm-1, gDateInfo.gd),
        isCurrentMonth: false,
        isToday: false,
        events: [],
      });
    }

    // Current month's days
    for (let i = 1; i <= monthLength; i++) {
      const jDate = { jy, jm, jd: i };
      const gDateInfo = toGregorian(jDate.jy, jDate.jm, jDate.jd);
      const dayEvents = events.filter(e => {
          const [ey, em, ed] = e.date.split('-').map(Number);
          if (e.repeatsAnnually) {
              return em === jm && ed === i;
          }
          return ey === jy && em === jm && ed === i;
      });
      monthDays.push({
        jalali: jDate,
        gregorian: new Date(gDateInfo.gy, gDateInfo.gm-1, gDateInfo.gd),
        isCurrentMonth: true,
        isToday: todayJalali.jy === jy && todayJalali.jm === jm && todayJalali.jd === i,
        events: dayEvents,
      });
    }

    // Next month's days
    const nextMonth = jm === 12 ? { jy: jy + 1, jm: 1 } : { jy, jm: jm + 1 };
    const remainingDays = 42 - monthDays.length; // 6 rows * 7 days
    for (let i = 1; i <= remainingDays; i++) {
        const jDate = { jy: nextMonth.jy, jm: nextMonth.jm, jd: i };
        const gDateInfo = toGregorian(jDate.jy, jDate.jm, jDate.jd);
        monthDays.push({
            jalali: jDate,
            gregorian: new Date(gDateInfo.gy, gDateInfo.gm-1, gDateInfo.gd),
            isCurrentMonth: false,
            isToday: false,
            events: [],
        });
    }

    return monthDays;
  };

  const days = generateMonthDays();

  const DayCell: React.FC<{ day: CalendarDay }> = ({ day }) => {
    const { jalali, gregorian, isCurrentMonth, isToday, events } = day;
    const dateString = jalaliToString(jalali);
    const customColor = dayColors[dateString];
    const colorInfo = COLOR_OPTIONS.find(c => c.value === customColor);

    const isHighlighted = highlightJalaliDate &&
        highlightJalaliDate.jy === jalali.jy &&
        highlightJalaliDate.jm === jalali.jm &&
        highlightJalaliDate.jd === jalali.jd;

    const isVeryImportantDay = isCurrentMonth && events.some(e => e.importance === 'خیلی مهم');
    const isImportantDay = isCurrentMonth && !isVeryImportantDay && events.some(e => e.importance === 'مهم');

    let bgClass = '';
    let borderClass = '';
    let hoverClass = '';
    let shadowClass = '';
    let transformClass = '';
    let animationClass = '';

    if (isHighlighted) {
      transformClass = 'scale-105 z-10';
      shadowClass = 'shadow-xl';
      animationClass = 'animate-pulse-shadow';
    }

    if (isVeryImportantDay) {
        bgClass = 'bg-amber-50 dark:bg-amber-900/30';
        borderClass = 'border-2 border-amber-400 dark:border-amber-500';
        if (!isHighlighted) shadowClass = 'shadow-md';
        hoverClass = 'hover:bg-amber-100/80 dark:hover:bg-amber-800/40';
    } else if (isImportantDay) {
        borderClass = 'border-2 border-sky-300 dark:border-sky-600';
        if (isCurrentMonth) {
            bgClass = colorInfo ? colorInfo.lightBg : 'bg-white dark:bg-gray-800';
            hoverClass = colorInfo ? 'hover:brightness-95 dark:hover:brightness-110' : 'hover:bg-gray-50 dark:hover:bg-gray-700';
        } else {
            bgClass = 'bg-gray-100 dark:bg-gray-800/50';
        }
    }
    else {
        borderClass = 'border border-gray-200 dark:border-gray-700';
        if (isCurrentMonth) {
            bgClass = colorInfo ? colorInfo.lightBg : 'bg-white dark:bg-gray-800';
            hoverClass = colorInfo ? 'hover:brightness-95 dark:hover:brightness-110' : 'hover:bg-gray-50 dark:hover:bg-gray-700';
        } else {
            bgClass = 'bg-gray-100 dark:bg-gray-800/50';
        }
    }

    const cellClasses = `relative group flex flex-col h-28 sm:h-32 p-1 sm:p-2 overflow-hidden rounded-md transition-all duration-200 ${bgClass} ${borderClass} ${hoverClass} ${shadowClass} ${transformClass} ${animationClass} ${isCurrentMonth ? 'cursor-pointer' : ''}`;

    const dayNumberClasses = `flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full text-xs sm:text-sm ${
      isToday ? 'bg-primary text-white font-bold' : isCurrentMonth ? 'text-gray-700 dark:text-gray-300' : 'text-gray-400 dark:text-gray-500'
    }`;
    
    const gregorianDayNumberClasses = `text-[10px] sm:text-xs ${
        isCurrentMonth ? 'text-gray-400 dark:text-gray-500' : 'text-gray-300 dark:text-gray-600'
    }`;

    return (
      <div className={cellClasses} onClick={() => isCurrentMonth && onDayClick(jalali)}>
         {isCurrentMonth && (
          <button 
              onClick={(e) => {
                  e.stopPropagation();
                  onDayColorChange(dateString);
              }}
              className="absolute bottom-1 right-1 p-1 rounded-full text-gray-400 dark:text-gray-500 hover:bg-gray-200/50 dark:hover:bg-gray-600/50 hover:text-gray-600 dark:hover:text-gray-300 opacity-25 group-hover:opacity-100 focus:opacity-100 transition-all z-10"
              aria-label="تغییر رنگ روز"
              title="تغییر رنگ روز"
          >
              <PaintBrushIcon className="w-4 h-4" />
          </button>
        )}
        <div className="flex justify-between items-start">
          <span className={gregorianDayNumberClasses}>{gregorian.getDate()}</span>
          <span className={dayNumberClasses}>{toPersianNumber(jalali.jd)}</span>
        </div>
        <div className="mt-1 space-y-1 overflow-y-auto pr-1">
          {events.map(event => {
            const colorClass = COLOR_OPTIONS.find(c => c.value === event.color)?.bg || 'bg-gray-500';
            const titleImportanceClass = event.importance === 'مهم' ? 'font-bold' : '';
            
            return (
              <div key={event.id} onClick={(e) => { e.stopPropagation(); onEventClick(event); }}
                className={`flex items-center p-0.5 sm:p-1 rounded-sm sm:rounded-md text-white text-[10px] sm:text-xs cursor-pointer hover:opacity-80 ${colorClass}`}>
                <span className={`truncate ms-1 ${titleImportanceClass}`}>{event.title}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };
  
  return (
    <>
      <div className="grid grid-cols-7 gap-1 text-center font-semibold text-gray-600 dark:text-gray-400 mb-2">
        {WEEK_DAYS.map(day => <div key={day}>{day}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {days.map((day, index) => <DayCell key={index} day={day} />)}
      </div>
    </>
  );
};

export default MonthGrid;