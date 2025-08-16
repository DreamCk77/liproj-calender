
import React from 'react';
import { ImportantDay, JalaliDate } from '../types';
import MonthGrid from './MonthGrid';

interface CalendarProps {
  currentDate: Date;
  events: ImportantDay[];
  dayColors: { [date: string]: string };
  onDayClick: (date: JalaliDate) => void;
  onEventClick: (event: ImportantDay) => void;
  onDayColorChange: (date: string) => void;
  highlightJalaliDate: JalaliDate | null;
}

const Calendar: React.FC<CalendarProps> = ({ currentDate, events, dayColors, onDayClick, onEventClick, onDayColorChange, highlightJalaliDate }) => {
  return (
    <div className="p-4 bg-gray-50 dark:bg-gray-900 flex-grow">
      <MonthGrid
        monthDate={currentDate}
        events={events}
        dayColors={dayColors}
        onDayClick={onDayClick}
        onEventClick={onEventClick}
        onDayColorChange={onDayColorChange}
        highlightJalaliDate={highlightJalaliDate}
      />
    </div>
  );
};

export default Calendar;