import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext();

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [lastNotification, setLastNotification] = useState(null);

  useEffect(() => {
    const base = import.meta.env.VITE_API_URL || undefined;
    const s = io(base, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    s.on('queue:notification', (payload) => {
      setLastNotification(payload);
    });

    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, lastNotification, clearNotification: () => setLastNotification(null) }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
