'use client';

import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { syncSystemBars } from '@/lib/theme-bars';

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    // Check initial stored preference or system preference
    const savedTheme = (localStorage.getItem('smoothconvert-theme') ||
      localStorage.getItem('swiftconvert-theme')) as 'light' | 'dark' | null;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initial = savedTheme || (prefersDark ? 'dark' : 'light');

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

    // Fallback for browsers that do not support View Transitions API
    if (!doc.startViewTransition || isReducedMotion) {
      setTheme(next);
      localStorage.setItem('smoothconvert-theme', next);
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      syncSystemBars(next);
      return;
    }

    // Capture the exact origin point of the click (or center of the toggle button)
    const buttonRect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX || buttonRect.left + buttonRect.width / 2;
    const y = event.clientY || buttonRect.top + buttonRect.height / 2;

    // Calculate maximum distance to the furthest screen corner for full coverage
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    // Run circular ripple reveal using native View Transitions
    const transition = doc.startViewTransition(() => {
      setTheme(next);
      localStorage.setItem('smoothconvert-theme', next);
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    });

    transition.ready.then(() => {
      // Sync system bars simultaneously as the visual circular ripple begins!
      syncSystemBars(next);

      const clipPath = [
        `circle(0px at ${x}px ${y}px)`,
        `circle(${endRadius}px at ${x}px ${y}px)`,
      ];

      document.documentElement.animate(
        {
          clipPath: clipPath,
        },
        {
          duration: 500,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    });

    if (transition.finished) {
      transition.finished.then(() => {
        syncSystemBars(next);
      });
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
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
