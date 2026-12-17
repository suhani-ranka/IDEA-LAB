import { useEffect, useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { useSocket } from '../context/SocketContext';

export default function LiveNotificationBanner() {
  const { lastNotification, clearNotification } = useSocket();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (lastNotification) {
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
        clearNotification();
      }, 9000);
      return () => clearTimeout(timer);
    }
  }, [lastNotification, clearNotification]);

  if (!visible || !lastNotification) return null;

  return (
    <div className="fixed top-20 right-4 z-50 max-w-sm rounded-2xl bg-[#382820] text-[#F8F3EC] border border-[#E8B49B]/40 p-4 shadow-2xl animate-chat-in flex items-start gap-3">
      <div className="w-9 h-9 rounded-xl bg-[#C56E52] flex items-center justify-center shrink-0">
        <BellRing className="w-5 h-5 text-white" />
      </div>
      <div className="flex-1 text-sm">
        <p className="font-semibold text-[#E8B49B]">
          Queue Update: {lastNotification.queueNumber}
        </p>
        <p className="text-xs text-[#F8F3EC]/90 mt-0.5">
          {lastNotification.customerName} — Status:{' '}
          <span className="font-bold text-white">{lastNotification.status}</span>
          {lastNotification.tableNumber ? ` (Table #${lastNotification.tableNumber})` : ''}
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          setVisible(false);
          clearNotification();
        }}
        className="text-white/70 hover:text-white"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
