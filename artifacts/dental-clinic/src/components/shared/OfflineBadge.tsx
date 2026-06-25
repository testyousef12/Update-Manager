import { WifiOff, RefreshCw, Wifi } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNetworkState } from '../../hooks/useNetworkStatus';

export function OfflineBadge() {
  const state = useNetworkState();
  const [showOnline, setShowOnline] = useState(false);

  // Briefly flash "متصل" when coming back online
  useEffect(() => {
    if (state === 'online') {
      setShowOnline(true);
      const t = setTimeout(() => setShowOnline(false), 3000);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [state]);

  if (state === 'offline') {
    return (
      <div
        className="fixed bottom-5 right-1/2 translate-x-1/2 z-50 flex items-center gap-2 bg-amber-500 text-white text-sm font-semibold px-5 py-2.5 rounded-full shadow-xl"
        dir="rtl"
      >
        <WifiOff className="w-4 h-4 shrink-0" />
        <span>غير متصل — البيانات تُحفظ محلياً</span>
      </div>
    );
  }

  if (state === 'syncing') {
    return (
      <div
        className="fixed bottom-5 right-1/2 translate-x-1/2 z-50 flex items-center gap-2 bg-blue-500 text-white text-sm font-semibold px-5 py-2.5 rounded-full shadow-xl"
        dir="rtl"
      >
        <RefreshCw className="w-4 h-4 shrink-0 animate-spin" />
        <span>جارٍ المزامنة مع السيرفر...</span>
      </div>
    );
  }

  if (showOnline) {
    return (
      <div
        className="fixed bottom-5 right-1/2 translate-x-1/2 z-50 flex items-center gap-2 bg-emerald-500 text-white text-sm font-semibold px-5 py-2.5 rounded-full shadow-xl transition-opacity"
        dir="rtl"
      >
        <Wifi className="w-4 h-4 shrink-0" />
        <span>تمت المزامنة ✓</span>
      </div>
    );
  }

  return null;
}
