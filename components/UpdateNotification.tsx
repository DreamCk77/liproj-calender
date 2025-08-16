import React from 'react';
import { SpinnerIcon, CheckIcon, XMarkIcon } from './icons';
import { UpdateStatus } from '../types';

interface UpdateNotificationProps {
  status: UpdateStatus | null;
  onClose: () => void;
  onRestart: () => void;
}

const UpdateNotification: React.FC<UpdateNotificationProps> = ({ status, onClose, onRestart }) => {
  if (!status) {
    return null;
  }

  const { message, downloaded, isError, progress } = status;

  let bgColor = 'bg-gray-800 dark:bg-gray-200';
  let textColor = 'text-white dark:text-gray-800';
  let icon = <SpinnerIcon className="w-5 h-5 animate-spin" />;

  if (downloaded) {
    bgColor = 'bg-green-600 dark:bg-green-500';
    textColor = 'text-white';
    icon = <CheckIcon className="w-5 h-5" />;
  } else if (isError) {
    bgColor = 'bg-red-600 dark:bg-red-500';
    textColor = 'text-white';
    icon = <XMarkIcon className="w-5 h-5" />;
  } else if (progress === undefined) {
    // This is for "checking" or "up to date" messages without progress
    bgColor = 'bg-blue-600 dark:bg-blue-500';
    textColor = 'text-white';
    icon = <CheckIcon className="w-5 h-5" />;
  }


  return (
    <div className={`fixed bottom-6 start-6 z-50 p-4 rounded-lg shadow-2xl flex items-center gap-4 max-w-sm animate-fade-in-up ${bgColor} ${textColor}`}>
      <div className="flex-shrink-0">{icon}</div>
      <div className="flex-grow">
        <p className="text-sm font-medium">{message}</p>
        {progress !== undefined && !downloaded && (
          <div className="w-full bg-gray-600/50 rounded-full h-1.5 mt-2">
            <div className="bg-blue-400 h-1.5 rounded-full" style={{ width: `${progress}%` }}></div>
          </div>
        )}
        {downloaded && (
          <button
            onClick={onRestart}
            className="mt-2 px-3 py-1 bg-white/20 hover:bg-white/30 text-white text-xs font-bold rounded-md"
          >
            راه‌اندازی مجدد
          </button>
        )}
      </div>
      <button onClick={onClose} className="p-1 rounded-full hover:bg-black/20 flex-shrink-0">
        <XMarkIcon className="w-4 h-4" />
      </button>
    </div>
  );
};

export default UpdateNotification;