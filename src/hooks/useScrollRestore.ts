import { useLayoutEffect } from 'react';

interface ScrollState {
  scrollY: number;
}

export function useScrollRestore(key: string, ready = true) {
  const storageKey = `scroll:${key}`;

  useLayoutEffect(() => {
    if (!ready) return;

    const saved = sessionStorage.getItem(storageKey);
    let retry: ReturnType<typeof setTimeout> | undefined;
    if (saved) {
      try {
        const state = JSON.parse(saved) as ScrollState;
        if (state.scrollY > 0) {
          window.scrollTo(0, state.scrollY);
          const position = window.scrollY;
          if (position < state.scrollY) {
            retry = setTimeout(() => {
              if (window.scrollY === position) window.scrollTo(0, state.scrollY);
            }, 150);
          }
        }
      } catch {
        sessionStorage.removeItem(storageKey);
      }
    }

    const handleScroll = () => {
      sessionStorage.setItem(storageKey, JSON.stringify({ scrollY: window.scrollY }));
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      clearTimeout(retry);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [ready, storageKey]);
}
