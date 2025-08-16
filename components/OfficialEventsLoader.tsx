import React, { useState } from 'react';
import { ImportantDay } from '../types';
import { toPersianNumber } from '../services/dateUtils';
import { ArrowDownTrayIcon, SpinnerIcon } from './icons';
import { GoogleGenAI, Type } from "@google/genai";

interface OfficialEventsLoaderProps {
  currentYear: number;
  isYearFetched: boolean;
  onLoad: (events: ImportantDay[]) => void;
}

const OfficialEventsLoader: React.FC<OfficialEventsLoaderProps> = ({ currentYear, isYearFetched, onLoad }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (!process.env.API_KEY) {
        throw new Error("API key is not configured.");
      }
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      const responseSchema = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            date: { type: Type.STRING },
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            category: { type: Type.STRING, enum: ['ملی', 'مذهبی'] },
            color: { type: Type.STRING },
            repeatsAnnually: { type: Type.BOOLEAN },
            isOfficial: { type: Type.BOOLEAN },
          },
          required: ['id', 'date', 'title', 'category', 'color', 'repeatsAnnually', 'isOfficial']
        },
      };

      const prompt = `Generate a list of important national and religious holidays in Iran for the Jalali year ${currentYear}. The response must be a valid JSON array. Each object in the array should conform to the following TypeScript interface:
      \`\`\`typescript
      interface ImportantDay {
        id: string; // A unique ID, you can use the date and a short title, e.g., '${currentYear}-01-01-nowruz'
        date: string; // Format: 'YYYY-MM-DD' in Jalali calendar. For example, '${currentYear}-01-13'.
        title: string; // The name of the event in Persian.
        description?: string; // An optional short description in Persian.
        category: 'ملی' | 'مذهبی'; // 'ملی' for national, 'مذهبی' for religious.
        color: string; // 'green' for 'ملی', 'purple' for 'مذهبی'.
        repeatsAnnually: true; // This should always be true for these events.
        isOfficial: true; // This should always be true.
      }
      \`\`\`
      Do not include any text, explanations, or markdown fences around the JSON array itself. The output must be only the JSON array.`;

      const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
          config: {
              responseMimeType: "application/json",
              responseSchema: responseSchema,
          },
      });
      
      const jsonStr = response.text.trim();
      const officialEvents: ImportantDay[] = JSON.parse(jsonStr);
      onLoad(officialEvents);

    } catch (e) {
      console.error("Failed to fetch official events:", e);
      setError('خطا در دریافت مناسبت‌ها. لطفاً دوباره تلاش کنید.');
    } finally {
      setIsLoading(false);
    }
  };

  const buttonText = isYearFetched
    ? `مناسبت‌ها دریافت شد`
    : `دریافت مناسبت‌های سال`;

  return (
    <div className="flex flex-col items-center">
      <button
        onClick={fetchEvents}
        disabled={isYearFetched || isLoading}
        className="flex items-center gap-2 px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <>
            <SpinnerIcon className="w-4 h-4 animate-spin" />
            <span>در حال دریافت...</span>
          </>
        ) : (
          <>
            {!isYearFetched && <ArrowDownTrayIcon className="w-4 h-4" />}
            <span>{buttonText}</span>
          </>
        )}
      </button>
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
};

export default OfficialEventsLoader;
