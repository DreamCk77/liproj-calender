import React, { useState, useEffect, useRef } from 'react';
import { JalaliDate } from '../types';
import { JALALI_MONTHS, WEEK_DAYS } from '../constants';
import { toJalaali, toGregorian, getDayOfWeek, jalaaliMonthLength, toPersianNumber } from '../services/dateUtils';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';

interface DatePickerProps {
  isOpen: boolean;
  onClose: () => void;
  onDateSelect: (date: Date) => void;
  selectedDate: Date;
  toggleRef: React.RefObject<HTMLButtonElement>;
}

const DatePicker: React.FC<DatePickerProps> = ({ isOpen, onClose, onDateSelect, selectedDate, toggleRef }) => {
  const [displayDate, setDisplayDate] = useState(selectedDate);
  const datePickerRef = useRef<HTMLDivElement>(null);

  const selectedJalali = toJalaali(selectedDate.getFullYear(), selectedDate.getMonth() + 1, selectedDate.getDate());
  const displayJalali = toJalaali(displayDate.getFullYear(), displayDate.getMonth() + 1, displayDate.getDate());

  useEffect(() => {
    // Sync display date with selected date when component opens or selected date changes
    if (isOpen) {
      setDisplayDate(selectedDate);
    }
  }, [selectedDate, isOpen]);
  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        datePickerRef.current && 
        !datePickerRef.current.contains(event.target as Node) &&
        toggleRef.current &&
        !toggleRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose, toggleRef]);

  if (!isOpen) return null;

  const handlePrevMonth = () => {
    const newDisplayDate = new Date(displayDate);
    newDisplayDate.setMonth(newDisplayDate.getMonth() - 1);
    setDisplayDate(newDisplayDate);
  };

  const handleNextMonth = () => {
    const newDisplayDate = new Date(displayDate);
    newDisplayDate.setMonth(newDisplayDate.getMonth() + 1);
    setDisplayDate(newDisplayDate);
  };
  
  const handleTodayClick = () => {
      const today = new Date();
      onDateSelect(today);
  }
  
  const handleDayClick = (dayJalali: JalaliDate) => {
      const gDate = toGregorian(dayJalali.jy, dayJalali.jm, dayJalali.jd);
      onDateSelect(new Date(gDate.gy, gDate.gm - 1, gDate.gd));
  }

  const generateDays = () => {
    const days = [];
    const { jy, jm } = displayJalali;
    const monthLength = jalaaliMonthLength(jy, jm);
    const firstDayOfMonthG = toGregorian(jy, jm, 1);
    const firstDayOfWeek = getDayOfWeek(new Date(firstDayOfMonthG.gy, firstDayOfMonthG.gm - 1, firstDayOfMonthG.gd));

    for (let i = 0; i < firstDayOfWeek; i++) {
        days.push(<div key={`empty-${i}`} className="w-8 h-8"></div>);
    }

    for (let i = 1; i <= monthLength; i++) {
        const dayJalali = { jy, jm, jd: i };
        const isSelected = selectedJalali.jy === jy && selectedJalali.jm === jm && selectedJalali.jd === i;
        const classes = `w-8 h-8 flex items-center justify-center rounded-full cursor-pointer text-sm ${
            isSelected ? 'bg-primary text-white' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
        }`;
        days.push(
            <div 
                key={i} 
                className={classes} 
                onClick={() => handleDayClick(dayJalali)}
            >
                {toPersianNumber(i)}
            </div>
        );
    }
    return days;
  };

  return (
    <div 
        ref={datePickerRef} 
        className="absolute top-full left-0 mt-2 w-64 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-3 z-30 animate-fade-in-up"
    >
      <div className="flex justify-between items-center mb-2">
        <button onClick={handlePrevMonth} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
          <ChevronLeftIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </button>
        <div className="font-semibold text-gray-800 dark:text-gray-200">
          {JALALI_MONTHS[displayJalali.jm - 1]} {toPersianNumber(displayJalali.jy)}
        </div>
        <button onClick={handleNextMonth} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
          <ChevronRightIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-500 dark:text-gray-400 mb-2">
        {WEEK_DAYS.map(day => <div key={day}>{day}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-y-1 items-center justify-center">
        {generateDays()}
      </div>
      <div className="mt-3 pt-2 border-t border-gray-200 dark:border-gray-700">
         <button onClick={handleTodayClick} className="w-full text-center px-3 py-1 text-sm text-primary hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors">
            برو به امروز
         </button>
      </div>
    </div>
  );
};

export default DatePicker;