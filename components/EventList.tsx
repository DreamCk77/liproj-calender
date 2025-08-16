import React, { useState, useMemo } from 'react';
import { ImportantDay, EventCategory, EventImportance } from '../types';
import { CATEGORIES, JALALI_MONTHS, COLOR_OPTIONS, IMPORTANCE_LEVELS } from '../constants';
import { toPersianNumber } from '../services/dateUtils';
import { PencilIcon, TrashIcon, StarIcon } from './icons';

interface EventListProps {
  events: ImportantDay[];
  onEdit: (event: ImportantDay) => void;
  onDelete: (eventId: string) => void;
  onColorChange: (eventId: string, newColor: string) => void;
}

const EventList: React.FC<EventListProps> = ({ events, onEdit, onDelete, onColorChange }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<EventCategory | 'all'>('all');
  const [filterImportance, setFilterImportance] = useState<EventImportance | 'all'>('all');


  const filteredEvents = useMemo(() => {
    return events
      .filter(event => {
        const titleMatch = event.title.toLowerCase().includes(searchTerm.toLowerCase());
        const categoryMatch = filterCategory === 'all' || event.category === filterCategory;
        const importanceMatch = filterImportance === 'all' || (event.importance || 'معمولی') === filterImportance;
        return titleMatch && categoryMatch && importanceMatch;
      })
      .sort((a, b) => {
        const dateA = a.date;
        const dateB = b.date;
        return dateA.localeCompare(dateB);
      });
  }, [events, searchTerm, filterCategory, filterImportance]);

  const EventItem: React.FC<{ event: ImportantDay }> = ({ event }) => {
    const [y, m, d] = event.date.split('-').map(Number);
    const colorInfo = COLOR_OPTIONS.find(c => c.value === event.color);
    
    const handleCycleColor = (e: React.MouseEvent) => {
      // Prevent color change if a button inside the item is clicked
      if ((e.target as HTMLElement).closest('button')) {
        return;
      }
      
      const currentIndex = COLOR_OPTIONS.findIndex(c => c.value === event.color);
      // If color not found, currentIndex will be -1, so next index will be 0.
      const nextIndex = (currentIndex + 1) % COLOR_OPTIONS.length;
      const newColor = COLOR_OPTIONS[nextIndex].value;
      onColorChange(event.id, newColor);
    };

    return (
        <li 
            onClick={handleCycleColor}
            className={`rounded-lg shadow p-4 flex items-center space-x-4 space-x-reverse cursor-pointer transition-colors duration-200 ${colorInfo?.lightBg || 'bg-white dark:bg-gray-800'}`}
        >
            <div className={`w-3 h-16 rounded-r-md ${colorInfo?.bg || 'bg-gray-500'}`}></div>
            <div className="flex-grow min-w-0">
                <div className="flex justify-between items-start">
                    <div>
                        <div className="flex items-center gap-2">
                            {event.importance === 'خیلی مهم' && <StarIcon className="w-4 h-4 text-yellow-500" />}
                            <h3 className={`text-gray-800 dark:text-gray-100 ${event.importance === 'مهم' ? 'font-bold' : 'font-semibold'}`}>{event.title}</h3>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            {event.repeatsAnnually ? 'هر سال، ' : ''}
                            {`${toPersianNumber(d)} ${JALALI_MONTHS[m - 1]}`}{!event.repeatsAnnually ? ` ${toPersianNumber(y)}` : ''}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">{event.category}</p>
                    </div>
                    <div className="flex space-x-1 sm:space-x-2 space-x-reverse">
                        <button onClick={() => onEdit(event)} className="p-1 text-gray-500 hover:text-primary dark:hover:text-primary">
                            <PencilIcon className="w-5 h-5" />
                        </button>
                        <button onClick={() => onDelete(event.id)} className="p-1 text-gray-500 hover:text-red-600 dark:hover:text-red-400">
                            <TrashIcon className="w-5 h-5" />
                        </button>
                    </div>
                </div>
                {event.description && <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">{event.description}</p>}
            </div>
        </li>
    );
  };


  return (
    <div className="p-4 md:p-6 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">همه‌ی روزهای مهم</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <input
            type="text"
            placeholder="جستجوی عنوان..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full md:col-span-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-white dark:bg-gray-700"
          />
          <select
            value={filterCategory}
            onChange={e => setFilterCategory(e.target.value as EventCategory | 'all')}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-white dark:bg-gray-700"
          >
            <option value="all">همه‌ی دسته‌ها</option>
            {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>
          <select
            value={filterImportance}
            onChange={e => setFilterImportance(e.target.value as EventImportance | 'all')}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-white dark:bg-gray-700"
          >
            <option value="all">همه‌ی اهمیت‌ها</option>
            {IMPORTANCE_LEVELS.map(level => <option key={level} value={level}>{level}</option>)}
          </select>
        </div>

        {filteredEvents.length > 0 ? (
          <ul className="space-y-4">
            {filteredEvents.map(event => (
              <EventItem key={event.id} event={event} />
            ))}
          </ul>
        ) : (
          <div className="text-center py-16">
            <p className="text-gray-500 dark:text-gray-400">رویدادی یافت نشد.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default EventList;