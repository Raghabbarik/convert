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
    // Default strictly to Light Mode unless user explicitly toggled Dark Mode
    const savedTheme = (localStorage.getItem('smoothconvert-theme') ||
      localStorage.getItem('swiftconvert-theme')) as 'light' | 'dark' | null;
    const initial: 'light' | 'dark' = savedTheme === 'dark' ? 'dark' : 'light';

    setTheme(initial);
    if (initial === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    syncSystemBars(initial);
  }, []);

  const toggleTheme = (event: React.MouseEvent<HTMLButtonElement>) => {
    const next = theme === 'light' ? 'dark' : 'light';

    const doc = document as any;
    const isReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Smooth CSS color-fade fallback when View Transitions API is unavailable
    if (!doc.startViewTransition || isReducedMotion) {
      document.documentElement.classList.add('theme-fade-transition');
      setTheme(next);
      localStorage.setItem('smoothconvert-theme', next);
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      syncSystemBars(next);
      setTimeout(() => {
        document.documentElement.classList.remove('theme-fade-transition');
      }, 360);
      return;
    }

    // Use exact center of the toggle button as circular ripple origin
    const buttonRect = event.currentTarget.getBoundingClientRect();
    const x = buttonRect.left + buttonRect.width / 2;
    const y = buttonRect.top + buttonRect.height / 2;

    // Maximum radius to reach the farthest screen corner smoothly
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    // Run smooth GPU-composited circular reveal
    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        setTheme(next);
      });
      localStorage.setItem('smoothconvert-theme', next);
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    });

    transition.ready.then(() => {
      // Sync top & bottom system bars just as the expanding wave passes them
      setTimeout(() => syncSystemBars(next), 120);

      const clipPath = [
        `circle(0px at ${x}px ${y}px)`,
        `circle(${endRadius}px at ${x}px ${y}px)`,
      ];

      document.documentElement.animate(
        {
          clipPath: clipPath,
        },
        {
          duration: 460,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
          fill: 'both',
        }
      );
    });
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn(
        "rounded-full p-2 select-none outline-none focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:outline-none shadow-none border-0 active:scale-90 transition-transform overflow-hidden [-webkit-tap-highlight-color:transparent]",
        className
      )}
      onClick={toggleTheme}
      title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label="Toggle theme"
    >
      {theme === 'dark' ? (
        <Sun className="h-4 w-4 text-amber-400 transition-transform rotate-0 hover:rotate-45" />
      ) : (
        <Moon className="h-4 w-4 text-slate-700 dark:text-slate-300 transition-transform rotate-0 hover:-rotate-12" />
      )}
    </Button>
  );
}
