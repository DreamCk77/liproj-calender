import React from 'react';
import * as XLSX from 'xlsx';
import { ImportantDay } from '../types';
import { ArrowDownTrayIcon } from './icons';

interface EventExporterProps {
  events: ImportantDay[];
  isDisabled?: boolean;
  asMenuItem?: boolean;
}

const EventExporter: React.FC<EventExporterProps> = ({ events, isDisabled, asMenuItem = false }) => {

  const handleExport = () => {
    // 1. Format data for export
    const exportData = events.map(event => ({
      'تاریخ': event.date,
      'عنوان': event.title,
      'توضیحات': event.description || '',
      'دسته': event.category,
      'رنگ': event.color,
      'تکرار سالانه': event.repeatsAnnually ? 'بله' : 'خیر',
      'اهمیت': event.importance || 'معمولی',
    }));

    // 2. Create worksheet and workbook
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'رویدادها');
    
    // Set column widths for better readability
    worksheet['!cols'] = [
        { wch: 12 }, // تاریخ
        { wch: 30 }, // عنوان
        { wch: 40 }, // توضیحات
        { wch: 10 }, // دسته
        { wch: 10 }, // رنگ
        { wch: 12 }, // تکرار سالانه
        { wch: 12 }, // اهمیت
    ];

    // 3. Trigger download
    XLSX.writeFile(workbook, 'تقویم-لیپرژ.xlsx');
  };

  if (asMenuItem) {
    return (
      <button
        onClick={handleExport}
        disabled={events.length === 0 || isDisabled}
        className="w-full text-right flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50"
      >
        <ArrowDownTrayIcon className="w-5 h-5" />
        <span>خروجی اکسل</span>
      </button>
    );
  }

  return (
    <button
      onClick={handleExport}
      disabled={events.length === 0 || isDisabled}
      className="flex items-center gap-2 px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
      title="خروجی اکسل از رویدادها"
    >
      <ArrowDownTrayIcon className="w-4 h-4" />
      <span>اکسپورت</span>
    </button>
  );
};

export default EventExporter;