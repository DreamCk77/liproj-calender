import React, { useState, useEffect, useRef, useCallback } from 'react';
import Calendar from './components/Calendar';
import VerticalCalendar from './components/VerticalCalendar';
import EventModal from './components/EventModal';
import EventList from './components/EventList';
import EventImporter from './components/EventImporter';
import EventExporter from './components/EventExporter';
import FilteredDaysView from './components/FilteredDaysView';
import UpdateNotification from './components/UpdateNotification';
import useLocalStorage from './hooks/useLocalStorage';
import { ImportantDay, JalaliDate, CalendarFilter, UpdateStatus } from './types';
import { toJalaali, toGregorian, toPersianNumber, stringToJalali, jalaaliMonthLength } from './services/dateUtils';
import { JALALI_MONTHS, COLOR_OPTIONS } from './constants';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, SunIcon, MoonIcon, PaintBrushIcon, CheckIcon, XMarkIcon, ArrowsUpDownIcon, ArrowsRightLeftIcon, EllipsisVerticalIcon, ChevronDownIcon, ArrowPathIcon } from './components/icons';

type Theme = 'light' | 'dark';
type HeaderLayout = {
  right: string[];
  center: string[];
  left: string[];
};
type CalendarLayout = 'horizontal' | 'vertical';

const logoUrl = "https://liproj.com/wp-content/uploads/2025/06/logo-liproj-svg-9b54cf.svg";

const App: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useLocalStorage<ImportantDay[]>('shamsi-calendar-events', []);
  const [dayColors, setDayColors] = useLocalStorage<{ [date: string]: string }>('shamsi-calendar-day-colors', {});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedJalaliDate, setSelectedJalaliDate] = useState<JalaliDate>(toJalaali(currentDate.getFullYear(), currentDate.getMonth() + 1, currentDate.getDate()));
  const [eventToEdit, setEventToEdit] = useState<ImportantDay | null>(null);
  const [view, setView] = useState<'calendar' | 'list'>('calendar');
  const [theme, setTheme] = useLocalStorage<Theme>('shamsi-calendar-theme', 'light');
  const [isEditMode, setIsEditMode] = useState(false);
  const [calendarLayout, setCalendarLayout] = useLocalStorage<CalendarLayout>('shamsi-calendar-layout', 'horizontal');
  const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
  const [calendarFilter, setCalendarFilter] = useState<CalendarFilter>('none');
  const [highlightJalaliDate, setHighlightJalaliDate] = useState<JalaliDate | null>(null);
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus | null>(null);
  const updateStatusTimerRef = useRef<number | null>(null);


  const defaultLayout: HeaderLayout = {
      right: ['title'],
      center: ['monthNavigator'],
      left: ['viewToggle', 'settingsMenu']
  };
  const [headerLayout, setHeaderLayout] = useLocalStorage<HeaderLayout>('shamsi-calendar-header-layout', defaultLayout);
  const [initialLayout, setInitialLayout] = useState<HeaderLayout | null>(null);

  useEffect(() => {
    // Clear any existing timer when status changes
    if (updateStatusTimerRef.current) {
      clearTimeout(updateStatusTimerRef.current);
    }

    // Set a timer to clear non-persistent messages
    if (updateStatus?.autoClose) {
      updateStatusTimerRef.current = window.setTimeout(() => {
        setUpdateStatus(null);
      }, 4000);
    }
    
    return () => {
        if (updateStatusTimerRef.current) {
            clearTimeout(updateStatusTimerRef.current);
        }
    }
  }, [updateStatus]);

  useEffect(() => {
    if (window.updateApi) {
      const removeListener = window.updateApi.onUpdateStatus((status) => {
        setUpdateStatus(status);
      });
      return removeListener; // Cleanup on unmount
    }
  }, []);
  
  useEffect(() => {
    if (highlightJalaliDate) {
        const timer = setTimeout(() => {
            setHighlightJalaliDate(null);
        }, 2000); // The animation will last for 2 seconds
        return () => clearTimeout(timer);
    }
  }, [highlightJalaliDate]);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const handlePrevMonth = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() - 1);
    setCurrentDate(newDate);
  };
  
  const handleNextMonth = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + 1);
    setCurrentDate(newDate);
  };
  
  const handleGoToday = () => {
    const today = new Date();
    setCurrentDate(today);
  }

  const handleDayClick = (jalaliDate: JalaliDate) => {
    setSelectedJalaliDate(jalaliDate);
    setEventToEdit(null);
    setIsModalOpen(true);
  };
  
  const handleEventClick = (event: ImportantDay) => {
    setEventToEdit(event);
    setSelectedJalaliDate(stringToJalali(event.date));
    setIsModalOpen(true);
  };

  const handleSaveEvent = (event: ImportantDay) => {
    setEvents(prevEvents => {
      const existingIndex = prevEvents.findIndex(e => e.id === event.id);
      if (existingIndex > -1) {
        const updatedEvents = [...prevEvents];
        updatedEvents[existingIndex] = event;
        return updatedEvents;
      }
      return [...prevEvents, event];
    });
    setIsModalOpen(false);
    setEventToEdit(null);
  };
  
  const handleDeleteEvent = (eventId: string) => {
      setEvents(prevEvents => prevEvents.filter(e => e.id !== eventId));
      setIsModalOpen(false);
      setEventToEdit(null);
  };

  const handleColorChange = (eventId: string, newColor: string) => {
    setEvents(prevEvents => 
      prevEvents.map(event => 
        event.id === eventId ? { ...event, color: newColor } : event
      )
    );
  };
  
  const handleDayColorChange = (date: string) => {
    setDayColors(prevColors => {
      const newColors = { ...prevColors };
      const currentColor = newColors[date];
      const colorValues = COLOR_OPTIONS.map(c => c.value);
      const currentIndex = currentColor ? colorValues.indexOf(currentColor) : -1;
      
      const nextIndex = currentIndex + 1;

      if (nextIndex < colorValues.length) {
        newColors[date] = colorValues[nextIndex];
      } else {
        delete newColors[date]; // Cycle complete, remove color
      }
      
      return newColors;
    });
  };

  const handleImportEvents = (importedEvents: ImportantDay[]) => {
    setEvents(prevEvents => {
        const existingEventSignatures = new Set(prevEvents.map(e => `${e.date}|${e.title}`));
        const newUniqueEvents = importedEvents.filter(e => !existingEventSignatures.has(`${e.date}|${e.title}`));
        
        if (typeof alert !== 'undefined') {
          alert(`${toPersianNumber(newUniqueEvents.length)} رویداد جدید اضافه شد.\n${toPersianNumber(importedEvents.length - newUniqueEvents.length)} رویداد تکراری نادیده گرفته شد.`);
        }
        
        return [...prevEvents, ...newUniqueEvents];
    });
    setIsSettingsMenuOpen(false);
  };

  const handleEnterEditMode = () => {
    setInitialLayout(headerLayout);
    setIsEditMode(true);
  };

  const handleSaveLayout = () => {
    setIsEditMode(false);
    setInitialLayout(null);
  };

  const handleCancelEdit = () => {
    if (initialLayout) {
        setHeaderLayout(initialLayout);
    }
    setIsEditMode(false);
    setInitialLayout(null);
  };


  const Header = ({ isEditMode }: { isEditMode: boolean }) => {
    const [draggedItem, setDraggedItem] = useState<string | null>(null);
    const [dragOverZone, setDragOverZone] = useState<string | null>(null);
    const [selectedItem, setSelectedItem] = useState<string | null>(null);
    const settingsMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isEditMode) {
            setSelectedItem(null);
        }
    }, [isEditMode]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (settingsMenuRef.current && !settingsMenuRef.current.contains(event.target as Node)) {
                setIsSettingsMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleThemeChange = () => {
        setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
    };

    const toggleCalendarLayout = () => {
        setCalendarLayout(prev => prev === 'horizontal' ? 'vertical' : 'horizontal');
    };

    const handleCheckForUpdates = () => {
        window.updateApi?.checkForUpdates();
        setIsSettingsMenuOpen(false);
    }

    const ThemeIcon = ({className = "w-5 h-5 text-gray-600 dark:text-gray-300"}) => {
        if (theme === 'light') return <MoonIcon className={className} />;
        return <SunIcon className={className} />;
    };
    
    const headerItems: { [key: string]: { node: React.ReactNode, name: string } } = {
        'title': { 
            node: (
                <div className="flex items-center gap-2 cursor-default">
                    <img src={logoUrl} alt="لوگوی لیپرژ" className="h-9 sm:h-10 w-auto" />
                    <h1 className="hidden sm:block text-xl font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap">
                        تقویم لیپرژ
                    </h1>
                </div>
            ), 
            name: 'عنوان' 
        },
        'monthNavigator': {
            node: (() => {
                const headerJalali = toJalaali(currentDate.getFullYear(), currentDate.getMonth() + 1, currentDate.getDate());
                const isNavDisabled = isEditMode || view !== 'calendar';
                const isFilterActive = calendarFilter !== 'none';
                const areNavControlsDisabled = isNavDisabled || isFilterActive;
                
                const [isTodayMenuOpen, setIsTodayMenuOpen] = useState(false);
                const [isGoToDateVisible, setIsGoToDateVisible] = useState(false);
                const [goToJalali, setGoToJalali] = useState<JalaliDate>(headerJalali);
                const todayMenuRef = useRef<HTMLDivElement>(null);
                
                useEffect(() => {
                    if (isTodayMenuOpen) {
                        setIsGoToDateVisible(false); // Reset form visibility when menu opens
                        const currentJalali = toJalaali(currentDate.getFullYear(), currentDate.getMonth() + 1, currentDate.getDate());
                        setGoToJalali(currentJalali);
                    }
                }, [isTodayMenuOpen, currentDate]);
                
                const handleGoToDateChange = (part: 'jy' | 'jm' | 'jd', value: number) => {
                    setGoToJalali(prev => {
                        const newDate = { ...prev, [part]: value };
                
                        if (part === 'jy' || part === 'jm') {
                            const monthLen = jalaaliMonthLength(newDate.jy, newDate.jm);
                            if (newDate.jd > monthLen) {
                                newDate.jd = monthLen;
                            }
                        }
                        return newDate;
                    });
                };

                const handleGoToDateSubmit = () => {
                    const { jy, jm, jd } = goToJalali;
                    const gregorianDate = toGregorian(jy, jm, jd);
                    const newDate = new Date(gregorianDate.gy, gregorianDate.gm - 1, gregorianDate.gd);
                    setCurrentDate(newDate);
                    setView('calendar');
                    setCalendarFilter('none');
                    setIsTodayMenuOpen(false);
                    setHighlightJalaliDate(goToJalali);
                };

                useEffect(() => {
                    const handleClickOutside = (event: MouseEvent) => {
                        if (todayMenuRef.current && !todayMenuRef.current.contains(event.target as Node)) {
                            setIsTodayMenuOpen(false);
                        }
                    };
                    document.addEventListener('mousedown', handleClickOutside);
                    return () => {
                        document.removeEventListener('mousedown', handleClickOutside);
                    };
                }, []);
                
                const filterTitle = calendarFilter === 'important' ? 'روزهای مهم' : calendarFilter === 'very-important' ? 'روزهای خیلی مهم' : '';
                const yearsToShow = [headerJalali.jy - 1, headerJalali.jy, headerJalali.jy + 1];

                return (
                    <div className={`flex items-center gap-1 bg-gray-100 dark:bg-gray-700/50 p-1 rounded-lg transition-opacity ${isNavDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        <button disabled={areNavControlsDisabled} onClick={handlePrevMonth} className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50" aria-label="ماه قبل">
                            <ChevronLeftIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                        </button>
                        <div
                           className="px-4 py-1.5 text-sm font-semibold w-36 text-center text-gray-800 dark:text-gray-200 select-none"
                           aria-label="ماه و سال جاری"
                        >
                            {isFilterActive ? filterTitle : `${JALALI_MONTHS[headerJalali.jm - 1]} ${toPersianNumber(headerJalali.jy)}`}
                        </div>
                        <button disabled={areNavControlsDisabled} onClick={handleNextMonth} className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50" aria-label="ماه بعد">
                            <ChevronRightIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                        </button>
                        <div className="w-px h-5 bg-gray-300 dark:bg-gray-600 mx-1"></div>
                        <div className="relative" ref={todayMenuRef}>
                            <button 
                                disabled={isNavDisabled}
                                onClick={() => setIsTodayMenuOpen(p => !p)}
                                className="flex items-center gap-1 px-3 py-1.5 text-sm rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50"
                            >
                                <span>فیلتر</span>
                                <ChevronDownIcon className="w-4 h-4" />
                            </button>
                             {isTodayMenuOpen && (
                                <div className={`absolute top-full end-0 mt-2 ${isGoToDateVisible ? 'w-56' : 'w-48'} bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-30 animate-fade-in-up`}>
                                    {isGoToDateVisible ? (
                                        <div className="p-3 space-y-3">
                                            <div className="space-y-1">
                                                <label htmlFor="goto-year" className="text-xs font-medium text-gray-600 dark:text-gray-400 px-1">سال</label>
                                                <select
                                                    id="goto-year" value={goToJalali.jy} onChange={e => handleGoToDateChange('jy', Number(e.target.value))}
                                                    className="w-full text-center px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 focus:outline-none focus:ring-1 focus:ring-primary"
                                                >
                                                    {yearsToShow.map(year => (
                                                        <option key={year} value={year}>{toPersianNumber(year)}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="space-y-1">
                                                <label htmlFor="goto-month" className="text-xs font-medium text-gray-600 dark:text-gray-400 px-1">ماه</label>
                                                <select
                                                    id="goto-month" value={goToJalali.jm} onChange={e => handleGoToDateChange('jm', Number(e.target.value))}
                                                    className="w-full text-right px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 focus:outline-none focus:ring-1 focus:ring-primary"
                                                >
                                                    {JALALI_MONTHS.map((month, index) => (
                                                        <option key={index + 1} value={index + 1}>{month}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="space-y-1">
                                                <label htmlFor="goto-day" className="text-xs font-medium text-gray-600 dark:text-gray-400 px-1">روز</label>
                                                <select
                                                    id="goto-day" value={goToJalali.jd} onChange={e => handleGoToDateChange('jd', Number(e.target.value))}
                                                    className="w-full text-center px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 focus:outline-none focus:ring-1 focus:ring-primary"
                                                >
                                                    {Array.from({ length: jalaaliMonthLength(goToJalali.jy, goToJalali.jm) }, (_, i) => i + 1).map(day => (
                                                        <option key={day} value={day}>{toPersianNumber(day)}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="flex justify-end gap-2 pt-2">
                                                <button onClick={() => setIsGoToDateVisible(false)} className="px-3 py-1 text-xs rounded-md text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700">لغو</button>
                                                <button onClick={handleGoToDateSubmit} className="px-3 py-1 text-xs rounded-md bg-primary text-white hover:bg-primary/90">برو</button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="py-1">
                                            <button onClick={() => { handleGoToday(); setCalendarFilter('none'); setIsTodayMenuOpen(false); }} className="w-full text-right px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700">
                                                برو به امروز
                                            </button>
                                            <button onClick={() => setIsGoToDateVisible(true)} className="w-full text-right px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700">
                                                برو به تاریخ...
                                            </button>
                                            <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
                                            <button onClick={() => { setCalendarFilter('important'); setIsTodayMenuOpen(false); }} className="w-full text-right px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700">
                                                روزهای مهم
                                            </button>
                                            <button onClick={() => { setCalendarFilter('very-important'); setIsTodayMenuOpen(false); }} className="w-full text-right px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700">
                                                روزهای خیلی مهم
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                );
            })(),
            name: 'جهت‌یاب ماه'
        },
        'viewToggle': { 
            node: (
                <div className="flex items-center bg-gray-200 dark:bg-gray-700 rounded-lg p-1">
                    <button disabled={isEditMode} onClick={() => setView('calendar')} className={`px-3 py-1 text-sm rounded-md disabled:opacity-50 ${view === 'calendar' ? 'bg-white dark:bg-gray-800 shadow' : ''}`}>تقویم</button>
                    <button disabled={isEditMode} onClick={() => { setView('list'); setCalendarFilter('none'); }} className={`px-3 py-1 text-sm rounded-md disabled:opacity-50 ${view === 'list' ? 'bg-white dark:bg-gray-800 shadow' : ''}`}>لیست</button>
                </div>
            ), 
            name: 'نمای تقویم/لیست' 
        },
        'settingsMenu': {
            node: (
                 <div className="relative" ref={settingsMenuRef}>
                    <button 
                        disabled={isEditMode} 
                        onClick={() => setIsSettingsMenuOpen(prev => !prev)} 
                        className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-50" 
                        aria-label="تنظیمات"
                    >
                        <EllipsisVerticalIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                    </button>
                    {isSettingsMenuOpen && (
                        <div className="absolute top-full end-0 mt-2 w-60 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-30 animate-fade-in-up py-1">
                            <button
                                onClick={handleThemeChange}
                                className="w-full text-right flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                                <ThemeIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                                <span>{theme === 'light' ? 'حالت تاریک' : 'حالت روشن'}</span>
                            </button>
                             <button 
                                disabled={view !== 'calendar'} 
                                onClick={toggleCalendarLayout} 
                                className="w-full text-right flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50"
                            >
                                {calendarLayout === 'horizontal' 
                                    ? <ArrowsUpDownIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" /> 
                                    : <ArrowsRightLeftIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                                }
                                <span>{calendarLayout === 'horizontal' ? 'نمایش عمودی' : 'نمایش افقی'}</span>
                            </button>

                            <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
                            
                            <EventImporter onImport={handleImportEvents} isDisabled={isEditMode} asMenuItem />
                            <EventExporter events={events} isDisabled={isEditMode} asMenuItem />

                             <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
                            <button
                                onClick={handleCheckForUpdates}
                                className="w-full text-right flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                                <ArrowPathIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                                <span>بررسی برای به‌روزرسانی</span>
                            </button>

                            <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
                            <div className="px-4 py-2 text-xs text-center text-gray-400 dark:text-gray-500">
                                نسخه 1.1.0
                            </div>
                        </div>
                    )}
                </div>
            ),
            name: 'تنظیمات'
        },
    };

    useEffect(() => {
        // One-time migration to move items into the settings menu for existing users
        setHeaderLayout(currentLayout => {
            const newLayout = JSON.parse(JSON.stringify(currentLayout));
            let layoutChanged = false;

            const allItems = new Set(Object.values(newLayout).flat());
            const itemsToMove = ['importer', 'exporter', 'theme', 'calendarLayoutToggle'];
            const settingsMenuId = 'settingsMenu';

            const needsMigration = itemsToMove.some(item => allItems.has(item));

            if (needsMigration) {
                // Remove all items that should be in the menu
                Object.keys(newLayout).forEach(zoneKey => {
                    const zone = zoneKey as keyof HeaderLayout;
                    const originalLength = newLayout[zone].length;
                    newLayout[zone] = newLayout[zone].filter((id: string) => !itemsToMove.includes(id));
                     if (newLayout[zone].length !== originalLength) {
                        layoutChanged = true;
                    }
                });

                // Add settings menu if it's not already there
                const allCleanedItems = new Set(Object.values(newLayout).flat());
                if (!allCleanedItems.has(settingsMenuId)) {
                    if (!newLayout.left) newLayout.left = [];
                    newLayout.left.push(settingsMenuId);
                    layoutChanged = true;
                }
            }
            
            return layoutChanged ? newLayout : currentLayout;
        });
    }, []); 


    const handleMoveItem = (itemId: string, direction: 'left' | 'right') => {
        let itemZone: 'left' | 'center' | 'right' | null = null;
        let itemIndex = -1;

        for (const zone of (['right', 'center', 'left'] as const)) {
            const index = headerLayout[zone].indexOf(itemId);
            if (index !== -1) {
                itemZone = zone;
                itemIndex = index;
                break;
            }
        }

        if (itemZone === null || itemIndex === -1) return;

        const newLayout = JSON.parse(JSON.stringify(headerLayout));
        const zoneItems = newLayout[itemZone];
        
        // In RTL, moving visually to the right means swapping with a lower index.
        if (direction === 'left' && itemIndex > 0) { 
            [zoneItems[itemIndex], zoneItems[itemIndex - 1]] = [zoneItems[itemIndex - 1], zoneItems[itemIndex]];
        } 
        // In RTL, moving visually to the left means swapping with a higher index.
        else if (direction === 'right' && itemIndex < zoneItems.length - 1) { 
            [zoneItems[itemIndex], zoneItems[itemIndex + 1]] = [zoneItems[itemIndex + 1], zoneItems[itemIndex]];
        } else {
            return;
        }

        setHeaderLayout(newLayout);
    };

    const handleDragStart = (e: React.DragEvent<HTMLDivElement>, itemId: string) => {
        setDraggedItem(itemId);
        e.dataTransfer.effectAllowed = 'move';
        setSelectedItem(null); // Hide move controls during drag
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>, zoneId: string) => {
        e.preventDefault();
        if (zoneId !== dragOverZone) {
            setDragOverZone(zoneId);
        }
    };

    const handleDragLeave = () => {
        setDragOverZone(null);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>, targetZoneId: 'left' | 'center' | 'right') => {
        e.preventDefault();
        if (!draggedItem) return;

        const newLayout = JSON.parse(JSON.stringify(headerLayout));
        Object.keys(newLayout).forEach(zone => {
            newLayout[zone] = newLayout[zone].filter((id: string) => id !== draggedItem);
        });
        
        const targetZoneElement = e.currentTarget;
        const dropX = e.clientX;
        const children = Array.from(targetZoneElement.children).filter(child => (child as HTMLElement).dataset.itemId);
        let insertAtIndex = children.length;

        for (let i = 0; i < children.length; i++) {
            const child = children[i] as HTMLElement;
            const rect = child.getBoundingClientRect();
            // For RTL, if dropX is greater than midpoint, insert before
            const midX = rect.left + rect.width / 2;
            if (dropX > midX) { 
                insertAtIndex = i;
                break;
            }
        }
        
        newLayout[targetZoneId].splice(insertAtIndex, 0, draggedItem);
        
        setHeaderLayout(newLayout);
        setDraggedItem(null);
        setDragOverZone(null);
    };

    const handleDragEnd = () => {
        setDraggedItem(null);
        setDragOverZone(null);
    };

    const renderZone = (zoneId: 'left' | 'center' | 'right') => {
        const justifyContent = zoneId === 'center' ? 'justify-center' : (zoneId === 'left' ? 'justify-end' : 'justify-start');
        return (
            <div
                id={`zone-${zoneId}`}
                onDragOver={(e) => isEditMode && handleDragOver(e, zoneId)}
                onDragLeave={() => isEditMode && handleDragLeave()}
                onDrop={(e) => isEditMode && handleDrop(e, zoneId)}
                className={`flex items-center gap-2 md:gap-3 transition-colors duration-300 ${isEditMode ? 'p-2 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg min-h-[56px]' : ''} ${dragOverZone === zoneId ? 'bg-gray-200 dark:bg-gray-700' : ''} ${justifyContent} ${zoneId === 'center' ? 'flex-grow' : ''}`}
            >
                {(headerLayout[zoneId] || []).map((itemId: string) => (
                    headerItems[itemId] && (
                        <div
                            key={itemId}
                            data-item-id={itemId}
                            draggable={isEditMode}
                            onClick={() => {
                                if (isEditMode) {
                                    setSelectedItem(prev => prev === itemId ? null : itemId);
                                }
                            }}
                            onDragStart={(e) => isEditMode && handleDragStart(e, itemId)}
                            onDragEnd={() => isEditMode && handleDragEnd()}
                            className={`relative group transition-all duration-200 ${isEditMode ? 'p-1 rounded-md' : ''} ${selectedItem === itemId ? 'ring-2 ring-primary ring-offset-2 ring-offset-white dark:ring-offset-gray-800' : ''}`}
                        >
                            {isEditMode && selectedItem === itemId && (
                                <div className="absolute -top-8 right-1/2 translate-x-1/2 flex items-center bg-gray-700 dark:bg-gray-200 text-white dark:text-black rounded-md shadow-lg z-20 p-0.5 animate-fade-in-up">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleMoveItem(itemId, 'left'); }}
                                        className="p-1 hover:bg-gray-600 dark:hover:bg-gray-300 rounded-l-sm"
                                        aria-label="انتقال به راست"
                                    >
                                        <ChevronLeftIcon className="w-4 h-4" />
                                    </button>
                                    <div className="w-px h-4 bg-gray-500 dark:bg-gray-400"></div>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleMoveItem(itemId, 'right'); }}
                                        className="p-1 hover:bg-gray-600 dark:hover:bg-gray-300 rounded-r-sm"
                                        aria-label="انتقال به چپ"
                                    >
                                        <ChevronRightIcon className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                            {headerItems[itemId].node}
                            {isEditMode && (
                                <div className="absolute inset-0 cursor-grab" aria-hidden="true" />
                            )}
                        </div>
                    )
                ))}
            </div>
        );
    };

    return (
        <header className="p-4 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm shadow-md sticky top-0 z-20">
            <div className="flex items-center justify-between gap-2 flex-wrap md:gap-4">
                {renderZone('right')}
                {renderZone('center')}
                {renderZone('left')}
            </div>
            {isEditMode && (
                <div className="text-center text-sm text-gray-600 dark:text-gray-400 mt-2 p-2 bg-gray-100 dark:bg-gray-700 rounded-md animate-fade-in-up">
                    برای جابجایی، ابزارها را بکشید یا روی آنها کلیک کرده و از فلش‌ها استفاده کنید.
                </div>
            )}
        </header>
    );
  };
  
  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      <Header isEditMode={isEditMode} />
      <main className="flex-grow flex flex-col">
        {view === 'calendar' ? (
          <div className="flex flex-col flex-grow">
             {calendarFilter !== 'none' ? (
                <FilteredDaysView
                    events={events}
                    dayColors={dayColors}
                    filter={calendarFilter}
                    onEventClick={handleEventClick}
                    onDayColorChange={handleDayColorChange}
                />
            ) : calendarLayout === 'horizontal' ? (
                <Calendar
                    currentDate={currentDate}
                    events={events}
                    dayColors={dayColors}
                    onDayClick={handleDayClick}
                    onEventClick={handleEventClick}
                    onDayColorChange={handleDayColorChange}
                    highlightJalaliDate={highlightJalaliDate}
                />
            ) : (
                <VerticalCalendar
                    events={events}
                    dayColors={dayColors}
                    onDayClick={handleDayClick}
                    onEventClick={handleEventClick}
                    onDayColorChange={handleDayColorChange}
                    onGoToday={handleGoToday}
                    highlightJalaliDate={highlightJalaliDate}
                />
            )}
          </div>
        ) : (
          <EventList events={events} onEdit={handleEventClick} onDelete={handleDeleteEvent} onColorChange={handleColorChange} />
        )}
      </main>
      
      {/* Add Event FAB */}
      <button
        onClick={() => handleDayClick(toJalaali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()))}
        className="fixed bottom-6 end-6 bg-primary text-white rounded-full p-4 shadow-lg hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:focus:ring-offset-gray-900 transition-transform transform hover:scale-110 z-30"
        aria-label="افزودن رویداد جدید"
        title="افزودن رویداد جدید"
      >
        <PlusIcon className="w-6 h-6" />
      </button>

      {isEditMode ? (
        <div className="fixed bottom-6 start-6 flex items-center gap-2 z-30 bg-white dark:bg-gray-800 p-2 rounded-full shadow-lg animate-fade-in-up">
            <button
                onClick={handleSaveLayout}
                className="bg-green-500 text-white rounded-full p-3 hover:bg-green-600 transition-transform transform hover:scale-110"
                aria-label="ذخیره چیدمان"
                title="ذخیره چیدمان"
            >
                <CheckIcon className="w-5 h-5" />
            </button>
            <button
                onClick={handleCancelEdit}
                className="bg-gray-500 text-white rounded-full p-3 hover:bg-gray-600 transition-transform transform hover:scale-110"
                aria-label="لغو تغییرات"
                title="لغو تغییرات"
            >
                <XMarkIcon className="w-5 h-5" />
            </button>
        </div>
        ) : updateStatus === null && ( // Only show edit button if update notification is not visible
        <button
            onClick={handleEnterEditMode}
            className="fixed bottom-6 start-6 bg-gray-600 text-white rounded-full p-4 shadow-lg hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900 transition-transform transform hover:scale-110 z-30"
            aria-label="شخصی‌سازی هدر"
            title="شخصی‌سازی هدر"
        >
            <PaintBrushIcon className="w-6 h-6" />
        </button>
        )}

      <EventModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveEvent}
        onDelete={handleDeleteEvent}
        eventToEdit={eventToEdit}
        selectedJalaliDate={selectedJalaliDate}
      />

      <UpdateNotification 
        status={updateStatus}
        onClose={() => setUpdateStatus(null)}
        onRestart={() => window.updateApi?.restartApp()}
      />
    </div>
  );
};

export default App;