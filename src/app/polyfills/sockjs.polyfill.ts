// src/app/polyfills/sockjs.polyfill.ts
import { isPlatformBrowser } from '@angular/common';

export function initializeSockJSPolyfill(platformId: any) {
  if (isPlatformBrowser(platformId)) {
    // Polyfill pour SockJS dans le navigateur
    (window as any).global = window;
    (window as any).process = {
      env: { DEBUG: undefined },
      version: '',
      browser: true
    };

    // Polyfill pour Buffer si nécessaire
    (window as any).Buffer = (window as any).Buffer || {
      isBuffer: () => false
    };
  }
}
