import React, { useMemo } from 'react';
import { ImportantDay, CalendarFilter } from '../types';
import { JALALI_MONTHS, COLOR_OPTIONS } from '../constants';
import { stringToJalali, toPersianNumber } from '../services/dateUtils';
import { PaintBrushIcon } from './icons';

interface FilteredDaysViewProps {
  events: ImportantDay[];
  dayColors: { [date: string]: string };
  filter: Exclude<CalendarFilter, 'none'>;
  onEventClick: (event: ImportantDay) => void;
  onDayColorChange: (date: string) => void;
}

const FilteredDaysView: React.FC<FilteredDaysViewProps> = ({ events, dayColors, filter, onEventClick, onDayColorChange }) => {
  const { title, targetImportance } = useMemo(() => {
    if (filter === 'important') {
      return { title: 'روزهای مهم', targetImportance: 'مهم' as const };
    }
    return { title: 'روزهای خیلی مهم', targetImportance: 'خیلی مهم' as const };
  }, [filter]);

  const filteredAndGroupedEvents = useMemo(() => {
    const groups: { [date: string]: ImportantDay[] } = {};

    events
      .filter(event => (event.importance || 'معمولی') === targetImportance)
      .forEach(event => {
        if (!groups[event.date]) {
          groups[event.date] = [];
        }
        groups[event.date].push(event);
      });
    
    Object.values(groups).forEach(dayEvents => dayEvents.sort((a,b) => a.title.localeCompare(b.title)));
    
    return Object.entries(groups).sort(([dateA], [dateB]) => dateA.localeCompare(dateB));
  }, [events, targetImportance]);
  
  const DayCard: React.FC<{ date: string; dayEvents: ImportantDay[] }> = ({ date, dayEvents }) => {
      const jalaliDate = stringToJalali(date);
      const customColor = dayColors[date];
      const colorInfo = COLOR_OPTIONS.find(c => c.value === customColor);
      
      const cardClasses = `relative group flex flex-col p-4 overflow-hidden rounded-lg transition-all duration-200 border border-gray-200 dark:border-gray-700 shadow-sm ${
        colorInfo ? colorInfo.lightBg : 'bg-white dark:bg-gray-800'
      } hover:shadow-md hover:border-primary/50 dark:hover:border-primary/50`;

      return (
          <div className={cardClasses}>
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-bold text-lg text-gray-800 dark:text-gray-200">
                      {`${toPersianNumber(jalaliDate.jd)} ${JALALI_MONTHS[jalaliDate.jm - 1]} ${toPersianNumber(jalaliDate.jy)}`}
                  </h3>
                   <button 
                      onClick={(e) => {
                          e.stopPropagation();
                          onDayColorChange(date);
                      }}
                      className="p-1.5 rounded-full text-gray-400 dark:text-gray-500 hover:bg-gray-200/50 dark:hover:bg-gray-600/50 hover:text-gray-600 dark:hover:text-gray-300 opacity-25 group-hover:opacity-100 focus:opacity-100 transition-all z-10"
                      aria-label="تغییر رنگ روز"
                      title="تغییر رنگ روز"
                  >
                      <PaintBrushIcon className="w-4 h-4" />
                  </button>
              </div>
              <div className="space-y-2">
                  {dayEvents.map(event => {
                      const eventColorInfo = COLOR_OPTIONS.find(c => c.value === event.color);
                      return (
                          <div
                              key={event.id}
                              onClick={() => onEventClick(event)}
                              className={`p-2 rounded-md cursor-pointer flex items-center gap-2 hover:brightness-90 dark:hover:brightness-110 ${eventColorInfo?.bg || 'bg-gray-400'}`}
                          >
                            <span className="text-sm font-medium text-white truncate">{event.title}</span>
                          </div>
                      );
                  })}
              </div>
          </div>
      );
  }

  return (
    <div className="p-4 md:p-6 bg-gray-50 dark:bg-gray-900 flex-grow animate-fade-in-up">
      <div className="max-w-7xl mx-auto">
        <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white text-center">
          {title}
        </h2>

        {filteredAndGroupedEvents.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredAndGroupedEvents.map(([date, dayEvents]) => (
              <DayCard key={date} date={date} dayEvents={dayEvents} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <p className="text-lg text-gray-500 dark:text-gray-400">
              هیچ رویداد «{targetImportance}» یافت نشد.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FilteredDaysView;
