import React, { useState, useEffect, useRef, useCallback, useLayoutEffect } from 'react';
import MonthGrid from './MonthGrid';
import { ImportantDay, JalaliDate } from '../types';
import { JALALI_MONTHS } from '../constants';
import { toJalaali, toPersianNumber, toGregorian } from '../services/dateUtils';
import { SpinnerIcon } from './icons';

interface VerticalCalendarProps {
  events: ImportantDay[];
  dayColors: { [date: string]: string };
  onDayClick: (date: JalaliDate) => void;
  onEventClick: (event: ImportantDay) => void;
  onDayColorChange: (date: string) => void;
  onGoToday: () => void;
  highlightJalaliDate: JalaliDate | null;
}

// Number of months to load at a time. Reduced for smoother updates.
const BATCH_SIZE = 2;

interface MonthWrapperProps extends Omit<VerticalCalendarProps, 'onGoToday'> {
    month: Date;
}

// A memoized wrapper that lazy-loads the expensive MonthGrid component
// only when it is about to scroll into view.
const MonthWrapper = React.memo(({ month, ...restProps }: MonthWrapperProps) => {
    const [isIntersecting, setIsIntersecting] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;

        // The observer triggers the loading of the full MonthGrid.
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsIntersecting(true);
                    // Once visible, we don't need to observe it anymore.
                    observer.unobserve(element);
                }
            },
            { rootMargin: '500px' } // Pre-load when 500px away from viewport for a smoother feel.
        );

        observer.observe(element);

        return () => {
            if (element) {
               observer.unobserve(element);
            }
        };
    }, []);

    const jalali = toJalaali(month.getFullYear(), month.getMonth() + 1, 1);
    const monthId = `month-${jalali.jy}-${jalali.jm}`;
    
    // This placeholder height is calculated to approximate the actual height of a rendered month.
    // This is crucial for preventing content jumps when loading previous months.
    // On sm screens, DayCell h-32 is 8rem. 6 rows * 8rem + 5 gaps * 0.5rem = 50.5rem for the grid.
    // Plus h2 title + week day header. So min-h-[56rem] is a good approximation.
    return (
        <div ref={ref} id={monthId} className="mb-8 min-h-[56rem] animate-fade-in-up">
            <h2 className="text-xl font-bold text-center mb-4 text-gray-800 dark:text-gray-200 sticky top-0 bg-gray-50/80 dark:bg-gray-900/80 backdrop-blur-sm py-2 z-10">
                {JALALI_MONTHS[jalali.jm - 1]} {toPersianNumber(jalali.jy)}
            </h2>
            {isIntersecting ? (
                <MonthGrid monthDate={month} {...restProps} />
            ) : (
                <div className="flex justify-center items-center h-[52rem]">
                    <SpinnerIcon className="w-8 h-8 text-primary animate-spin" />
                </div>
            )}
        </div>
    );
});


const VerticalCalendar: React.FC<VerticalCalendarProps> = (props) => {
  const [months, setMonths] = useState<Date[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const topSentinelRef = useRef<HTMLDivElement>(null);
  const bottomSentinelRef = useRef<HTMLDivElement>(null);
  const initialScrollDone = useRef(false);
  const scrollHeightBeforeUpdate = useRef(0);
  const isLoadingTop = useRef(false);
  const isLoadingBottom = useRef(false);

  const today = new Date();

  // Initialize with a smaller range of months around the current date.
  useEffect(() => {
    const initialMonths: Date[] = [];
    for (let i = -2; i <= 2; i++) {
      initialMonths.push(new Date(today.getFullYear(), today.getMonth() + i, 1));
    }
    setMonths(initialMonths);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Effect to handle scrolling to the correct month, either on initial load or when navigating.
  useEffect(() => {
    if (!containerRef.current || months.length === 0) return;

    const todayJalali = toJalaali(today.getFullYear(), today.getMonth() + 1, 1);
    const targetJalali = props.highlightJalaliDate || (!initialScrollDone.current ? todayJalali : null);
    
    if (!targetJalali) return; // No scroll needed at this time.

    const targetMonthId = `month-${targetJalali.jy}-${targetJalali.jm}`;
    const element = document.getElementById(targetMonthId);

    if (element) {
      // If the target month is already rendered, scroll to it.
      const containerHeight = containerRef.current.clientHeight;
      const elementOffsetTop = element.offsetTop;
      const elementHeight = element.clientHeight;
      const scrollTop = elementOffsetTop - (containerHeight / 2) + (elementHeight / 2);
      
      const isNavigating = !!props.highlightJalaliDate;

      containerRef.current.scrollTo({
        top: scrollTop,
        behavior: isNavigating ? 'smooth' : 'auto',
      });
      
      if (!isNavigating) {
        initialScrollDone.current = true;
      }
    } else if (props.highlightJalaliDate) {
      // If navigating to a month that isn't rendered, reset the month list to center on it.
      const gregorian = toGregorian(props.highlightJalaliDate.jy, props.highlightJalaliDate.jm, 1);
      const targetDate = new Date(gregorian.gy, gregorian.gm - 1, 1);
      
      initialScrollDone.current = false; // Allow scrolling again after the month list is updated
      const newMonths: Date[] = [];
      for (let i = -2; i <= 2; i++) {
          newMonths.push(new Date(targetDate.getFullYear(), targetDate.getMonth() + i, 1));
      }
      setMonths(newMonths);
    }
  }, [months, props.highlightJalaliDate, today]);

  const loadMoreMonths = useCallback((direction: 'up' | 'down') => {
    if (direction === 'down') {
      if (isLoadingBottom.current) return;
      isLoadingBottom.current = true;

      setMonths(prev => {
        const lastMonth = prev[prev.length - 1];
        const newMonths = [];
        for (let i = 1; i <= BATCH_SIZE; i++) {
          newMonths.push(new Date(lastMonth.getFullYear(), lastMonth.getMonth() + i, 1));
        }
        isLoadingBottom.current = false;
        return [...prev, ...newMonths];
      });
    } else { // direction === 'up'
      if (isLoadingTop.current) return;
      isLoadingTop.current = true;
      
      if (containerRef.current) {
        scrollHeightBeforeUpdate.current = containerRef.current.scrollHeight;
      }

      setMonths(prev => {
        const firstMonth = prev[0];
        const newMonths = [];
        for (let i = BATCH_SIZE; i >= 1; i--) {
          newMonths.push(new Date(firstMonth.getFullYear(), firstMonth.getMonth() - i, 1));
        }
        isLoadingTop.current = false;
        return [...newMonths, ...prev];
      });
    }
  }, []);

  // After loading previous months, adjust scroll position to prevent the view from jumping.
  useLayoutEffect(() => {
    if (containerRef.current && scrollHeightBeforeUpdate.current > 0) {
      const newScrollHeight = containerRef.current.scrollHeight;
      const heightDifference = newScrollHeight - scrollHeightBeforeUpdate.current;
      containerRef.current.scrollTop += heightDifference;
      scrollHeightBeforeUpdate.current = 0;
    }
  });

  // Observe sentinels at the top and bottom to trigger loading more months.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            if (entry.target === topSentinelRef.current) {
              loadMoreMonths('up');
            } else if (entry.target === bottomSentinelRef.current) {
              loadMoreMonths('down');
            }
          }
        });
      },
      {
        root: null,
        rootMargin: '1000px', // Pre-load when 1000px away from viewport.
      }
    );

    const topEl = topSentinelRef.current;
    const bottomEl = bottomSentinelRef.current;

    if (topEl) observer.observe(topEl);
    if (bottomEl) observer.observe(bottomEl);

    return () => {
      if (topEl) observer.unobserve(topEl);
      if (bottomEl) observer.unobserve(bottomEl);
    };
  }, [loadMoreMonths]);

  const handleGoTodayClick = () => {
    const todayMonthId = `month-${toJalaali(today.getFullYear(), today.getMonth() + 1, 1).jy}-${toJalaali(today.getFullYear(), today.getMonth() + 1, 1).jm}`;
    const element = document.getElementById(todayMonthId);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      // If today's month isn't loaded, reset the state to center it again.
      initialScrollDone.current = false;
      const initialMonths: Date[] = [];
      for (let i = -2; i <= 2; i++) {
        initialMonths.push(new Date(today.getFullYear(), today.getMonth() + i, 1));
      }
      setMonths(initialMonths);
    }
  };

  return (
    <div ref={containerRef} className="flex-grow overflow-y-auto p-2 sm:p-4 bg-gray-50 dark:bg-gray-900 relative">
      <div ref={topSentinelRef} className="h-10 flex justify-center items-center"><SpinnerIcon className="w-6 h-6 text-primary" /></div>
      <div className="max-w-7xl mx-auto">
        {months.map(month => (
            <MonthWrapper 
                key={month.toISOString()} 
                month={month} 
                {...props} 
            />
        ))}
      </div>
      <div ref={bottomSentinelRef} className="h-10 flex justify-center items-center"><SpinnerIcon className="w-6 h-6 text-primary" /></div>
      <button onClick={handleGoTodayClick} className="fixed bottom-24 end-6 bg-white dark:bg-gray-700 text-primary dark:text-gray-200 rounded-full px-4 py-2 shadow-lg hover:bg-gray-100 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:focus:ring-offset-gray-900 transition-transform transform hover:scale-110 z-30">
        برو به امروز
      </button>
    </div>
  );
};

export default VerticalCalendar;