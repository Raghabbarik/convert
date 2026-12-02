'use client';

import React, { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { syncSystemBars } from '@/lib/theme-bars';
import { cn } from '@/lib/utils';

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const savedTheme = (localStorage.getItem('smoothconvert-theme') ||
      localStorage.getItem('swiftconvert-theme')) as 'light' | 'dark' | null;
    const initial: 'light' | 'dark' = savedTheme === 'dark' ? 'dark' : 'light';

    setTheme(initial);
    document.documentElement.classList.toggle('dark', initial === 'dark');
    syncSystemBars(initial);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    const root = document.documentElement;

    // Suppress per-element transition delays so header, cards, nav, and bars flip at the exact same frame
    root.classList.add('theme-instant');
    flushSync(() => {
      setTheme(next);
    });
    localStorage.setItem('smoothconvert-theme', next);
    root.classList.toggle('dark', next === 'dark');

    const tcMeta = document.getElementById('theme-color-meta') as HTMLMetaElement | null;
    if (tcMeta) tcMeta.content = next === 'dark' ? '#18181b' : '#f0f0f4';

    syncSystemBars(next);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        root.classList.remove('theme-instant');
      });
    });
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn(
        'rounded-full p-2 select-none outline-none focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:outline-none shadow-none border-0 active:scale-90 overflow-hidden [-webkit-tap-highlight-color:transparent]',
        className
      )}
      onClick={toggleTheme}
      title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label="Toggle theme"
    >
      {theme === 'dark' ? (
        <Sun className="h-4 w-4 text-amber-400" />
      ) : (
        <Moon className="h-4 w-4 text-slate-700 dark:text-slate-300" />
      )}
    </Button>
  );
}
