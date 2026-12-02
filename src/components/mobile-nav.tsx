'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Camera, LayoutGrid, QrCode, ShieldCheck } from 'lucide-react';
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
      icon: LayoutGrid,
      isActive: isToolsActive,
      onClick: handleToolsClick,
    },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      style={{
        paddingBottom: 'max(8px, var(--safe-area-inset-bottom, 8px), env(safe-area-inset-bottom, 8px))',
        backdropFilter: 'blur(20px) saturate(160%)',
        WebkitBackdropFilter: 'blur(20px) saturate(160%)',
        transform: 'translateZ(0)',
        WebkitTransform: 'translateZ(0)',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
      className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/75 supports-[backdrop-filter]:bg-background/65 border-t border-border/60 px-2 pt-1 shadow-lg select-none"
    >
      {/* 5-column grid guarantees zero horizontal layout shift or vibrating when switching tabs */}
      <div className="grid grid-cols-5 items-end max-w-md mx-auto h-[54px]">
        {navItems.map((item) => {
          const Icon = item.icon;
          if (item.highlight) {
            return (
              <Link
                key={item.label}
                href={item.href}
                prefetch={true}
                className="relative flex flex-col items-center justify-end w-full h-full pb-1.5 select-none group"
              >
                {/* Floating Raised Action Button with cutout ring and perfectly centered camera logo */}
                <div className="w-12 h-12 -mt-6 mb-1 rounded-full bg-gradient-to-tr from-primary via-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-primary/40 ring-4 ring-background transition-transform active:scale-90 duration-100 shrink-0">
                  <Camera className="w-6 h-6 text-white stroke-[2.2]" />
                </div>
                <span
                  className={cn(
                    'text-[10px] leading-none tracking-tight transition-colors duration-150',
                    item.isActive ? 'text-primary font-bold' : 'text-primary font-semibold'
                  )}
                >
                  {item.label}
                </span>
                <span
                  className={cn(
                    'w-1 h-1 rounded-full mt-1 transition-all',
                    item.isActive ? 'bg-primary scale-100' : 'bg-transparent scale-0'
                  )}
                />
              </Link>
            );
          }

          return (
            <Link
              key={item.label}
              href={item.href}
              prefetch={true}
              onClick={item.onClick}
              className="flex flex-col items-center justify-end w-full h-full pb-1.5 select-none transition-colors duration-150"
            >
              <div className="relative flex items-center justify-center w-6 h-6 mb-0.5">
                <Icon
                  className={cn(
                    'w-5 h-5 transition-colors duration-150',
                    item.isActive ? 'text-primary stroke-[2.3]' : 'text-muted-foreground stroke-[1.8]'
                  )}
                />
              </div>
              <span
                className={cn(
                  'text-[10px] leading-none transition-colors duration-150',
                  item.isActive ? 'text-primary font-bold' : 'text-muted-foreground font-medium'
                )}
              >
                {item.label}
              </span>
              <span
                className={cn(
                  'w-1 h-1 rounded-full mt-1 transition-all',
                  item.isActive ? 'bg-primary scale-100' : 'bg-transparent scale-0'
                )}
              />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
