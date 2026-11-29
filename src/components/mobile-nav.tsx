'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Camera, Sparkles, QrCode, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [isToolsVisible, setIsToolsVisible] = useState(false);

  // Pre-warm all primary mobile routes for instantaneous, zero-latency transitions
  useEffect(() => {
    try {
      router.prefetch('/');
      router.prefetch('/qr-generator');
      router.prefetch('/scan-to-pdf');
      router.prefetch('/verify');
    } catch {
      // Safe fallback if prefetch fails
    }
  }, [router]);

  // Track if user has scrolled down to the tools directory section on the home page
  useEffect(() => {
    if (pathname !== '/') {
      setIsToolsVisible(false);
      return;
    }

    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const toolsEl = document.getElementById('tools-section');
          if (toolsEl) {
            const rect = toolsEl.getBoundingClientRect();
            setIsToolsVisible(rect.top <= window.innerHeight * 0.45);
          } else {
            setIsToolsVisible(window.scrollY > 350);
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [pathname]);

  // Instant smooth scroll to top when tapping Home on the home page
  const handleHomeClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (pathname === '/') {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [pathname]
  );

  // Instant smooth scroll to tools directory section when tapping All Tools
  const handleToolsClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (pathname === '/') {
        e.preventDefault();
        const el = document.getElementById('tools-section');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    },
    [pathname]
  );

  const isHomeActive = pathname === '/' && !isToolsVisible;
  const isToolsActive =
    (pathname === '/' && isToolsVisible) ||
    (pathname !== '/' &&
      pathname !== '/qr-generator' &&
      pathname !== '/qr-converter' &&
      pathname !== '/scan-to-pdf' &&
      !pathname.startsWith('/verify'));

  const navItems = [
    {
      label: 'Home',
      href: '/',
      icon: Home,
      isActive: isHomeActive,
      onClick: handleHomeClick,
    },
    {
      label: 'QR Code',
      href: '/qr-generator',
      icon: QrCode,
      isActive: pathname === '/qr-generator' || pathname === '/qr-converter',
    },
    {
      label: 'Scan',
      href: '/scan-to-pdf',
      icon: Camera,
      isActive: pathname === '/scan-to-pdf',
      highlight: true,
    },
    {
      label: 'Verify',
      href: '/verify',
      icon: ShieldCheck,
      isActive: pathname.startsWith('/verify'),
    },
    {
      label: 'All Tools',
      href: '/#tools-section',
      icon: Sparkles,
      isActive: isToolsActive,
      onClick: handleToolsClick,
    },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom, 8px))' }}
      className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-md border-t border-border/80 px-2 pt-1.5 shadow-lg select-none touch-manipulation"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navItems.map(item => {
          const Icon = item.icon;
          if (item.highlight) {
            return (
              <Link
                key={item.label}
                href={item.href}
                prefetch={true}
                className="flex flex-col items-center -mt-5 group select-none touch-manipulation active:scale-90 transition-transform duration-75"
              >
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-primary to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-primary/30 group-hover:scale-105 transition-transform">
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-semibold text-primary mt-1">
                  {item.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.label}
              href={item.href}
              prefetch={true}
              onClick={item.onClick}
              className={cn(
                'flex flex-col items-center justify-center py-1 px-3 min-w-[54px] min-h-[46px] rounded-xl transition-all duration-75 select-none touch-manipulation active:scale-90 active:opacity-75',
                item.isActive
                  ? 'text-primary font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className={cn('w-5 h-5 mb-0.5 transition-transform duration-75', item.isActive && 'scale-110')} />
              <span className="text-[10px] font-medium leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
