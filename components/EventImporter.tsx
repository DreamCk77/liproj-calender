import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { ImportantDay, EventCategory, EventImportance } from '../types';
import { CATEGORIES, CATEGORY_COLORS, COLOR_OPTIONS, IMPORTANCE_LEVELS } from '../constants';
import { DocumentArrowUpIcon, SpinnerIcon, InformationCircleIcon } from './icons';

interface EventImporterProps {
  onImport: (events: ImportantDay[]) => void;
  isDisabled?: boolean;
  asMenuItem?: boolean;
}

const EventImporter: React.FC<EventImporterProps> = ({ onImport, isDisabled, asMenuItem = false }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const normalizeBoolean = (value: any): boolean => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') {
        const lower = value.toLowerCase();
        return lower === 'true' || lower === 'بله' || lower === 'yes';
    }
    return !!value;
  }

  const normalizeImportance = (value: any): EventImportance => {
    if (typeof value === 'string' && IMPORTANCE_LEVELS.includes(value as EventImportance)) {
        return value as EventImportance;
    }
    return 'معمولی';
  };


  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = event.target?.result;
        const workbook = XLSX.read(data, { type: 'binary', cellDates: true });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet, {
            header: ['تاریخ', 'عنوان', 'توضیحات', 'دسته', 'رنگ', 'تکرار سالانه', 'اهمیت'],
            range: 1 // Skip header row
        });

        const importedEvents: ImportantDay[] = json.map((row: any, index: number) => {
          const {
              'تاریخ': date,
              'عنوان': title,
              'توضیحات': description,
              'دسته': category,
              'رنگ': color,
              'تکرار سالانه': repeatsAnnually,
              'اهمیت': importance,
          } = row;

          if (!date || !title) {
            throw new Error(`ردیف ${index + 2}: تاریخ و عنوان الزامی هستند.`);
          }
          
          let normalizedDate: string = "";

          if (date instanceof Date) {
            // Handle JS Date objects created by xlsx library for date cells
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            normalizedDate = `${year}-${month}-${day}`;
          } else if (typeof date === 'string') {
            // Handle various string formats
            let cleanedDate = date.trim().replace(/[/.]/g, '-');
            const parts = cleanedDate.split('-');
            
            if (parts.length === 3) {
                const [y, m, d] = parts.map(p => p ? p.trim() : '');
                if (y && m && d && y.length === 4 && !isNaN(parseInt(y)) && !isNaN(parseInt(m)) && !isNaN(parseInt(d))) {
                    normalizedDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                }
            }
          }
          
          if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedDate)) {
              throw new Error(`ردیف ${index + 2}: فرمت تاریخ نامعتبر است. لطفاً از فرمت YYYY-MM-DD استفاده کنید (مثال: 1403-01-15).`);
          }

          const eventCategory = CATEGORIES.includes(category) ? category : 'شخصی';
          const eventColor = COLOR_OPTIONS.some(c => c.value === color) ? color : CATEGORY_COLORS[eventCategory];

          return {
            id: `${normalizedDate}-${title.replace(/\s+/g, '-')}-${index}`,
            date: normalizedDate,
            title,
            description: description || '',
            category: eventCategory,
            color: eventColor,
            repeatsAnnually: normalizeBoolean(repeatsAnnually),
            importance: normalizeImportance(importance),
          };
        });

        onImport(importedEvents);
      } catch (err: any) {
        console.error("Failed to parse Excel file:", err);
        setError(err.message || 'خطا در پردازش فایل. لطفاً از صحت فرمت فایل مطمئن شوید.');
      } finally {
        setIsLoading(false);
        // Reset file input value to allow re-uploading the same file
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
      }
    };
    
    reader.onerror = () => {
        setError('خطا در خواندن فایل.');
        setIsLoading(false);
    };

    reader.readAsBinaryString(file);
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleDownloadSample = () => {
    const sampleData = [
        {
            'تاریخ': '1403-01-01',
            'عنوان': 'نوروز',
            'توضیحات': 'آغاز سال نو شمسی',
            'دسته': 'ملی',
            'رنگ': 'green',
            'تکرار سالانه': 'بله',
            'اهمیت': 'خیلی مهم',
        },
        {
            'تاریخ': '1403-10-25',
            'عنوان': 'جلسه مهم کاری',
            'توضیحات': 'بررسی بودجه سال آینده',
            'دسته': 'کاری',
            'رنگ': 'primary',
            'تکرار سالانه': 'خیر',
            'اهمیت': 'مهم',
        }
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'نمونه');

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
    
    XLSX.writeFile(workbook, 'تقویم-نمونه.xlsx');
  };

  if (asMenuItem) {
    return (
      <>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".xlsx, .xls"
          className="hidden"
        />
        <button
          onClick={handleButtonClick}
          disabled={isLoading || isDisabled}
          className="w-full text-right flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <SpinnerIcon className="w-5 h-5 animate-spin" />
              <span>در حال پردازش...</span>
            </>
          ) : (
            <>
              <DocumentArrowUpIcon className="w-5 h-5" />
              <span>ایمپورت از اکسل</span>
            </>
          )}
        </button>
        <button
          onClick={handleDownloadSample}
          disabled={isDisabled}
          className="w-full text-right flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50"
        >
            <InformationCircleIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            <span>دانلود فایل نمونه</span>
        </button>
      </>
    );
  }

  return (
    <div className="flex flex-col items-center">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".xlsx, .xls"
        className="hidden"
      />
      <div className="flex flex-col items-center">
        <button
          onClick={handleButtonClick}
          disabled={isLoading || isDisabled}
          className="flex items-center gap-2 px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
          title="درون‌ریزی رویدادها از فایل اکسل"
        >
          {isLoading ? (
            <>
              <SpinnerIcon className="w-4 h-4 animate-spin" />
              <span>پردازش...</span>
            </>
          ) : (
            <>
              <DocumentArrowUpIcon className="w-4 h-4" />
              <span>ایمپورت از اکسل</span>
            </>
          )}
        </button>
        <button
            type="button"
            onClick={handleDownloadSample}
            className="mt-2 text-xs text-gray-500 dark:text-gray-400 hover:underline flex items-center gap-1"
            title="برای درون‌ریزی صحیح، از این فایل به عنوان الگو استفاده کنید."
        >
            <InformationCircleIcon className="w-4 h-4" />
            دانلود فایل نمونه
        </button>
      </div>

      {error && <p className="text-xs text-red-500 mt-1 max-w-xs text-center">{error}</p>}
    </div>
  );
};

export default EventImporter;