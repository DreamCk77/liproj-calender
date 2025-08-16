import React, { useState, useEffect } from 'react';
import { ImportantDay, EventCategory, JalaliDate, EventImportance } from '../types';
import { CATEGORIES, COLOR_OPTIONS, JALALI_MONTHS, IMPORTANCE_LEVELS } from '../constants';
import { toPersianNumber, stringToJalali, jalaliToString } from '../services/dateUtils';
import { XMarkIcon, TrashIcon } from './icons';

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (event: ImportantDay) => void;
  onDelete?: (eventId: string) => void;
  eventToEdit?: ImportantDay | null;
  selectedJalaliDate: JalaliDate;
}

const EventModal: React.FC<EventModalProps> = ({ isOpen, onClose, onSave, onDelete, eventToEdit, selectedJalaliDate }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EventCategory>('شخصی');
  const [color, setColor] = useState('blue');
  const [repeatsAnnually, setRepeatsAnnually] = useState(false);
  const [importance, setImportance] = useState<EventImportance>('معمولی');

  useEffect(() => {
    if (eventToEdit) {
      setTitle(eventToEdit.title);
      setDescription(eventToEdit.description || '');
      setCategory(eventToEdit.category);
      setColor(eventToEdit.color);
      setRepeatsAnnually(eventToEdit.repeatsAnnually);
      setImportance(eventToEdit.importance || 'معمولی');
    } else {
      setTitle('');
      setDescription('');
      setCategory('شخصی');
      setColor('blue');
      setRepeatsAnnually(false);
      setImportance('معمولی');
    }
  }, [eventToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;
    const newEvent: ImportantDay = {
      id: eventToEdit ? eventToEdit.id : new Date().toISOString(),
      date: eventToEdit ? eventToEdit.date : jalaliToString(selectedJalaliDate),
      title,
      description,
      category,
      color,
      repeatsAnnually,
      importance,
    };
    onSave(newEvent);
  };

  const handleDelete = () => {
    if (eventToEdit && onDelete) {
      onDelete(eventToEdit.id);
    }
  };

  const dateToDisplay = eventToEdit ? stringToJalali(eventToEdit.date) : selectedJalaliDate;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6 relative animate-fade-in-up">
        <button onClick={onClose} className="absolute top-4 left-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
          <XMarkIcon className="w-6 h-6" />
        </button>
        <h2 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">
          {eventToEdit ? 'ویرایش رویداد' : 'افزودن رویداد'}
        </h2>
        <p className="text-md text-gray-600 dark:text-gray-400 mb-6">
          {`برای روز ${toPersianNumber(dateToDisplay.jd)} ${JALALI_MONTHS[dateToDisplay.jm - 1]} ${toPersianNumber(dateToDisplay.jy)}`}
        </p>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">عنوان</label>
              <input type="text" id="title" value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-white dark:bg-gray-700" />
            </div>
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">توضیحات (اختیاری)</label>
              <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-white dark:bg-gray-700" />
            </div>
             <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">اهمیت</label>
                <div className="flex items-center space-x-4 space-x-reverse">
                    {IMPORTANCE_LEVELS.map(level => (
                        <label key={level} className="flex items-center cursor-pointer">
                            <input
                                type="radio"
                                name="importance"
                                value={level}
                                checked={importance === level}
                                onChange={() => setImportance(level)}
                                className="h-4 w-4 text-primary focus:ring-primary border-gray-300"
                            />
                            <span className="mr-2 text-sm text-gray-700 dark:text-gray-300">{level}</span>
                        </label>
                    ))}
                </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="category" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">دسته</label>
                <select id="category" value={category} onChange={(e) => setCategory(e.target.value as EventCategory)} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary bg-white dark:bg-gray-700">
                  {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">رنگ</label>
                <div className="flex space-x-reverse space-x-2">
                  {COLOR_OPTIONS.map(c => (
                    <button type="button" key={c.value} onClick={() => setColor(c.value)} className={`w-8 h-8 rounded-full ${c.bg} ${color === c.value ? 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-gray-800 ring-primary' : ''}`}></button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center">
              <input id="repeatsAnnually" type="checkbox" checked={repeatsAnnually} onChange={(e) => setRepeatsAnnually(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary ms-2" />
              <label htmlFor="repeatsAnnually" className="mr-2 block text-sm text-gray-900 dark:text-gray-300">هر سال تکرار شود</label>
            </div>
          </div>
          <div className="mt-6 flex justify-between items-center">
            <button type="submit" className="inline-flex justify-center rounded-md border border-transparent bg-primary py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">ذخیره</button>
            {eventToEdit && onDelete && (
              <button type="button" onClick={handleDelete} className="inline-flex items-center text-sm font-medium text-red-600 hover:text-red-800">
                <TrashIcon className="w-5 h-5 ml-1" />
                حذف رویداد
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default EventModal;