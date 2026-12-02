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

  const applyThemeDom = (next: 'light' | 'dark') => {
    const root = document.documentElement;
    flushSync(() => {
      setTheme(next);
    });
    localStorage.setItem('smoothconvert-theme', next);
    root.classList.toggle('dark', next === 'dark');

    const tcMeta = document.getElementById('theme-color-meta') as HTMLMetaElement | null;
    if (tcMeta) tcMeta.content = next === 'dark' ? '#18181b' : '#f0f0f4';

    syncSystemBars(next);
  };

  const toggleTheme = (event: React.MouseEvent<HTMLButtonElement>) => {
    const next = theme === 'light' ? 'dark' : 'light';
    const root = document.documentElement;
    const doc = document as any;
    const isReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!doc.startViewTransition || isReducedMotion) {
      root.classList.add('theme-fade-transition');
      applyThemeDom(next);
      setTimeout(() => {
        root.classList.remove('theme-fade-transition');
      }, 280);
      return;
    }

    const buttonRect = event.currentTarget.getBoundingClientRect();
    const x = buttonRect.left + buttonRect.width / 2;
    const y = buttonRect.top + buttonRect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    // Freeze individual section CSS transitions so the captured new-theme snapshot is 100% finished
    root.classList.add('theme-instant');

    let transition: any;
    try {
      transition = doc.startViewTransition(() => {
        applyThemeDom(next);
      });
    } catch {
      applyThemeDom(next);
      root.classList.remove('theme-instant');
      return;
    }

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 420,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
            fill: 'both',
          }
        );
      })
      .catch(() => {});

    Promise.resolve(transition.finished)
      .catch(() => {})
      .finally(() => {
        root.classList.remove('theme-instant');
      });
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn(
        'rounded-full p-2 select-none outline-none focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:outline-none shadow-none border-0 active:scale-90 transition-transform overflow-hidden [-webkit-tap-highlight-color:transparent]',
        className
      )}
      onClick={toggleTheme}
      title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label="Toggle theme"
    >
      {theme === 'dark' ? (
        <Sun className="h-4 w-4 text-amber-400 transition-transform duration-300 rotate-0 hover:rotate-45" />
      ) : (
        <Moon className="h-4 w-4 text-slate-700 dark:text-slate-300 transition-transform duration-300 rotate-0 hover:-rotate-12" />
      )}
    </Button>
  );
}
