'use client';

import { init, miniApp, mainButton, viewport, useLaunchParams } from '@telegram-apps/sdk-react';
import { PropsWithChildren, useEffect, useState } from 'react';

export function TelegramProvider({ children }: PropsWithChildren) {
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    try {
      init();
      
      if (miniApp.mount.isAvailable()) miniApp.mount();
      if (mainButton.mount.isAvailable()) mainButton.mount();
      if (viewport.mount.isAvailable()) viewport.mount();
      
      setInitialized(true);
    } catch (e) {
      console.error('TMA initialization failed:', e);
      // In web browser (not Telegram), we still want to show something if possible
      setInitialized(true); 
    }
  }, []);

  if (!initialized) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  return <>{children}</>;
}
