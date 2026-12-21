import React, { createContext, useContext, useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';

const NetworkContext = createContext({ isOffline: false });

// isOffline is true while the phone has no connection (Wi-Fi / mobile data off)
export function NetworkProvider({ children }) {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    // Called now, and again every time the connection changes
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOffline(state.isConnected === false); // null = not known yet: treat as online
    });
    return unsubscribe;
  }, []);

  return <NetworkContext.Provider value={{ isOffline }}>{children}</NetworkContext.Provider>;
}

export const useNetwork = () => useContext(NetworkContext);
