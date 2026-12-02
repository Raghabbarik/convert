'use client';

import React from 'react';
import { cn } from '@/lib/utils';

type Tone = 'brand' | 'ink';

/**
 * Determines whether a tool badge uses the brand primary purple-blue surface
 * or the deep matte ink-black surface (strictly keeping the brand + black palette).
 */
const INK_SLUGS = new Set([
  'split-pdf',
  'remove-pages',
  'organize-pdf',
  'compress-image',
  'compress-image-to-size',
  'jpg-to-pdf',
  'powerpoint-to-pdf',
  'html-to-pdf',
  'pdf-to-word',
  'pdf-to-excel',
  'rotate-pdf',
  'add-watermark',
  'unlock-pdf',
  'host-image-to-url',
  'pdf-to-image',
  'exam-photo-resizer',
  'passport-photo-maker',
]);

interface ToolLogoProps {
  slug: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ToolLogoProps['size']>, string> = {
  xs: 'w-6 h-6 rounded-md',
  sm: 'w-8 h-8 sm:w-9 sm:h-9 rounded-lg',
  md: 'w-9 h-9 sm:w-12 sm:h-12 rounded-xl',
  lg: 'w-16 h-16 sm:w-20 sm:h-20 rounded-2xl',
};

const SVG_SIZE_CLASSES: Record<NonNullable<ToolLogoProps['size']>, string> = {
  xs: 'w-3.5 h-3.5',
  sm: 'w-4 h-4 sm:w-[18px] sm:h-[18px]',
  md: 'w-5 h-5 sm:w-6 sm:h-6',
  lg: 'w-8 h-8 sm:w-10 sm:h-10',
};

export function getToolTone(slug: string): Tone {
  return INK_SLUGS.has(slug) ? 'ink' : 'brand';
}

function ToolArtwork({ slug, accent }: { slug: string; accent: string }) {
  switch (slug) {
    case 'merge-pdf':
      return (
        <>
          <rect x="3" y="4" width="8" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.9" />
          <rect x="13" y="10" width="8" height="10" rx="1.5" fill={accent} fillOpacity="0.35" stroke="currentColor" strokeWidth="1.9" />
          <path d="M14 5h4.5a1.5 1.5 0 0 1 1.5 1.5V8M10 19H5.5A1.5 1.5 0 0 1 4 17.5V16" stroke={accent} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M10.5 12h3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      );

    case 'split-pdf':
      return (
        <>
          <rect x="3" y="5" width="7" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.9" />
          <rect x="14" y="5" width="7" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.9" />
          <path d="M12 3v3M12 10v4M12 18v3" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        </>
      );

    case 'remove-pages':
      return (
        <>
          <path d="M6 4h8l4 4v12a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 20V5.5A1.5 1.5 0 0 1 6 4z" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="15.5" cy="15.5" r="4.5" fill={accent} stroke="currentColor" strokeWidth="1.6" />
          <path d="M13.8 13.8l3.4 3.4M17.2 13.8l-3.4 3.4" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );

    case 'extract-pages':
      return (
        <>
          <rect x="4" y="8" width="11" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.8" opacity="0.7" />
          <rect x="9" y="3" width="11" height="13" rx="1.5" fill={accent} fillOpacity="0.28" stroke="currentColor" strokeWidth="1.9" />
          <path d="M13 10l4-4m0 0h-3m3 0v3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'organize-pdf':
      return (
        <>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.9" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" fill={accent} fillOpacity="0.35" stroke={accent} strokeWidth="1.9" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.9" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.9" />
        </>
      );

    case 'scan-to-pdf':
      return (
        <>
          <path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M4 16v2.5A1.5 1.5 0 0 0 5.5 20H8M16 20h2.5a1.5 1.5 0 0 0 1.5-1.5V16" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          <rect x="7.5" y="7" width="9" height="10" rx="1" stroke="currentColor" strokeWidth="1.5" opacity="0.65" />
          <path d="M4 12h16" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
        </>
      );

    case 'compress-pdf':
      return (
        <>
          <path d="M12 3v5.5m0 0l-2.5-2.5M12 8.5l2.5-2.5" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="4" y="10" width="16" height="4" rx="1.2" stroke="currentColor" strokeWidth="1.9" />
          <path d="M12 21v-5.5m0 0l-2.5 2.5m2.5-2.5l2.5 2.5" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'compress-image':
      return (
        <>
          <rect x="6" y="6" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" />
          <path d="M7.5 15.5l2.8-2.8 2 2 2.2-2.2 2 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M3 3l3.5 3.5M21 3l-3.5 3.5M3 21l3.5-3.5M21 21l-3.5-3.5" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        </>
      );

    case 'compress-image-to-size':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="4.5" stroke={accent} strokeWidth="1.8" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        </>
      );

    case 'resize-image':
      return (
        <>
          <rect x="3.5" y="3.5" width="17" height="17" rx="2" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 2" />
          <rect x="6.5" y="9" width="8.5" height="8.5" rx="1.3" fill={accent} fillOpacity="0.3" stroke="currentColor" strokeWidth="1.8" />
          <path d="M13.5 6.5h4v4m0-4l-4.5 4.5" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'ocr-pdf':
      return (
        <>
          <path d="M5 4h9l4 4v5M5 4v15.5A1.5 1.5 0 0 0 6.5 21H11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M8 9h5M8 12.5h3.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="15.5" cy="15.5" r="3.5" fill={accent} fillOpacity="0.25" stroke={accent} strokeWidth="2" />
          <path d="M18.2 18.2L20.5 20.5" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
        </>
      );

    case 'jpg-to-pdf':
      return (
        <>
          <rect x="2.5" y="6.5" width="8.5" height="11" rx="1.4" stroke="currentColor" strokeWidth="1.8" />
          <path d="M4 15l2-2.2 1.5 1.4 1.5-1.6 1 2.4" stroke={accent} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M11 12h2.5" stroke={accent} strokeWidth="1.9" strokeLinecap="round" />
          <rect x="13.5" y="6.5" width="8" height="11" rx="1.4" fill={accent} fillOpacity="0.25" stroke="currentColor" strokeWidth="1.8" />
          <path d="M15.5 10.5h4M15.5 13.5h4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </>
      );

    case 'word-to-pdf':
      return (
        <>
          <rect x="4" y="3.5" width="16" height="17" rx="2.2" stroke="currentColor" strokeWidth="1.9" />
          <path d="M7.5 8.5l1.6 7 2.9-5 2.9 5 1.6-7" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'powerpoint-to-pdf':
      return (
        <>
          <rect x="3.5" y="4.5" width="17" height="13" rx="2" stroke="currentColor" strokeWidth="1.9" />
          <path d="M12 17.5v3M8.5 20.5h7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="12" cy="11" r="3.5" stroke={accent} strokeWidth="1.8" />
          <path d="M12 7.5V11h3.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'excel-to-pdf':
      return (
        <>
          <rect x="3.5" y="4" width="17" height="16" rx="2" stroke="currentColor" strokeWidth="1.9" />
          <path d="M3.5 9.5h17M3.5 14.5h17M9.5 4v16M15 4v16" stroke="currentColor" strokeWidth="1.6" />
          <rect x="9.5" y="9.5" width="5.5" height="5" fill={accent} fillOpacity="0.55" />
        </>
      );

    case 'html-to-pdf':
      return (
        <>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2" stroke="currentColor" strokeWidth="1.9" />
          <path d="M8.5 9.5L6 12l2.5 2.5M15.5 9.5L18 12l-2.5 2.5M13 8.5l-2 7" stroke={accent} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'pdf-to-jpg':
      return (
        <>
          <rect x="2.5" y="6.5" width="8" height="11" rx="1.4" stroke="currentColor" strokeWidth="1.8" />
          <path d="M4.5 10.5h4M4.5 13.5h3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M10.5 12H13" stroke={accent} strokeWidth="1.9" strokeLinecap="round" />
          <rect x="13" y="6.5" width="8.5" height="11" rx="1.4" fill={accent} fillOpacity="0.25" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="15.7" cy="9.7" r="1" fill={accent} />
          <path d="M14.5 15l2.2-2.2 1.6 1.5 1.8-1.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'pdf-to-word':
      return (
        <>
          <path d="M5.5 3.5h9l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-11.5A1.5 1.5 0 0 1 4 19V5A1.5 1.5 0 0 1 5.5 3.5z" stroke="currentColor" strokeWidth="1.8" />
          <path d="M7.5 11.5l1.3 4.5 1.7-3 1.7 3 1.3-4.5" stroke={accent} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M7.5 8h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );

    case 'pdf-to-powerpoint':
      return (
        <>
          <rect x="3.5" y="4.5" width="17" height="14.5" rx="2" stroke="currentColor" strokeWidth="1.9" />
          <path d="M8 15v-3.5M12 15V8.5M16 15v-5" stroke={accent} strokeWidth="2.3" strokeLinecap="round" />
        </>
      );

    case 'pdf-to-excel':
      return (
        <>
          <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.9" />
          <path d="M4 9h16M10 9v11" stroke="currentColor" strokeWidth="1.7" />
          <path d="M13 12.5l3.5 4.5M16.5 12.5L13 17" stroke={accent} strokeWidth="1.9" strokeLinecap="round" />
        </>
      );

    case 'pdf-to-pdfa':
      return (
        <>
          <path d="M12 3l7 3v5.5c0 4.5-3 7.8-7 9.5-4-1.7-7-5-7-9.5V6l7-3z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M9.5 14.5L12 8.5l2.5 6M10.3 12.8h3.4" stroke={accent} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'edit-pdf':
      return (
        <>
          <path d="M4 19.5h16" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <path d="M14.5 4.5l5 5-9.5 9.5H5v-5l9.5-9.5z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M12.5 6.5l5 5" stroke={accent} strokeWidth="1.8" />
        </>
      );

    case 'rotate-pdf':
      return (
        <>
          <path d="M19.5 11.5A7.5 7.5 0 1 1 17 6l2 2" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19.5 4.5V8H16" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="9" y="8.5" width="6" height="7.5" rx="1" stroke="currentColor" strokeWidth="1.8" />
        </>
      );

    case 'add-page-numbers':
      return (
        <>
          <path d="M6 3.5h8l4 4v11.5a1.5 1.5 0 0 1-1.5 1.5h-10.5A1.5 1.5 0 0 1 4.5 19V5A1.5 1.5 0 0 1 6 3.5z" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8 8.5h6M8 12h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
          <rect x="11.5" y="14" width="6.5" height="5" rx="1.2" fill={accent} />
          <path d="M14.8 15.2v2.6m-.8-2l.8-.6" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'add-watermark':
      return (
        <>
          <rect x="5" y="3.5" width="14" height="17" rx="2" stroke="currentColor" strokeWidth="1.8" />
          <path d="M7.5 16.5l9-9" stroke={accent} strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
          <path d="M12 6a2.5 2.5 0 0 1 2.5 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
        </>
      );

    case 'unlock-pdf':
      return (
        <>
          <rect x="5" y="11" width="14" height="9.5" rx="2" stroke="currentColor" strokeWidth="1.9" />
          <path d="M8.5 11V7.5a3.5 3.5 0 0 1 6.7-1.4" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="15.8" r="1.4" fill={accent} />
        </>
      );

    case 'protect-pdf':
      return (
        <>
          <rect x="5" y="11" width="14" height="9.5" rx="2" fill={accent} fillOpacity="0.22" stroke="currentColor" strokeWidth="1.9" />
          <path d="M8.5 11V7.5a3.5 3.5 0 0 1 7 0V11" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="15.5" r="1.4" fill="currentColor" />
        </>
      );

    case 'summarize-pdf':
      return (
        <>
          <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="8" cy="9" r="1.1" fill={accent} />
          <path d="M11 9h5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="8" cy="12.5" r="1.1" fill={accent} />
          <path d="M11 12.5h5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="8" cy="16" r="1.1" fill={accent} />
          <path d="M11 16h3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );

    case 'host-image-to-url':
      return (
        <>
          <path d="M6.5 16.5h11a3.5 3.5 0 0 0 .5-6.95A5 5 0 0 0 8.3 7.8a4 4 0 0 0-1.8 8.7z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9.5 16.5h5M10 14l2-2 2 2M12 12v7" stroke={accent} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'image-to-pdf':
      return (
        <>
          <rect x="3" y="6" width="12" height="14" rx="1.6" stroke="currentColor" strokeWidth="1.8" opacity="0.65" />
          <rect x="7" y="4" width="13.5" height="14.5" rx="1.8" fill={accent} fillOpacity="0.22" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="10.8" cy="8.2" r="1.2" fill={accent} />
          <path d="M9 15l3.2-3.2 2 2 2-2 2 3.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'pdf-to-image':
      return (
        <>
          <rect x="4" y="4" width="11" height="14" rx="1.6" stroke="currentColor" strokeWidth="1.8" />
          <rect x="9.5" y="7.5" width="11" height="12.5" rx="1.6" fill={accent} fillOpacity="0.3" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="13" cy="11.5" r="1.1" fill={accent} />
          <path d="M11.5 17l2.5-2.5 1.8 1.6 2.2-2.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'certificate-generator':
      return (
        <>
          <rect x="3.5" y="4" width="17" height="12.5" rx="1.8" stroke="currentColor" strokeWidth="1.8" />
          <path d="M7 8h10M7 11.5h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="15.5" cy="15" r="3" fill={accent} stroke="currentColor" strokeWidth="1.5" />
          <path d="M14 17.5V21l1.5-1 1.5 1v-3.5" stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
        </>
      );

    case 'qr-generator':
    case 'qr-converter':
      return (
        <>
          <rect x="4" y="4" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.9" />
          <rect x="6" y="6" width="2" height="2" fill={accent} />
          <rect x="14" y="4" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.9" />
          <rect x="16" y="6" width="2" height="2" fill={accent} />
          <rect x="4" y="14" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.9" />
          <rect x="6" y="16" width="2" height="2" fill={accent} />
          <path d="M14 14h2.5v2.5H14zM18 14h2v2h-2zM16.5 17.5H20V20h-3.5z" fill="currentColor" />
        </>
      );

    case 'exam-photo-resizer':
      return (
        <>
          <path d="M4 7V4.5h2.5M17.5 4.5H20V7M4 17v2.5h2.5M17.5 19.5H20V17" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="10" r="2.6" stroke="currentColor" strokeWidth="1.8" />
          <path d="M7.5 17.5a4.5 4.5 0 0 1 9 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );

    case 'sign-pdf':
      return (
        <>
          <path d="M4 18.5h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M5 14.5c2.2-5 4.2-6 4.8-3 .5 2.4-.8 4.4.8 4.4 1.6 0 3.2-4 4.4-4 1.2 0 .8 3.2 2.2 3.2 1 0 1.8-.9 2.5-2" stroke={accent} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'passport-photo-maker':
      return (
        <>
          <rect x="4" y="3.5" width="7" height="7.5" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="7.5" cy="6.2" r="1.2" fill={accent} />
          <path d="M5.5 9.5a2 2 0 0 1 4 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />

          <rect x="13" y="3.5" width="7" height="7.5" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="16.5" cy="6.2" r="1.2" fill={accent} />
          <path d="M14.5 9.5a2 2 0 0 1 4 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />

          <rect x="4" y="13" width="7" height="7.5" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="7.5" cy="15.7" r="1.2" fill={accent} />
          <path d="M5.5 19a2 2 0 0 1 4 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />

          <rect x="13" y="13" width="7" height="7.5" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="16.5" cy="15.7" r="1.2" fill={accent} />
          <path d="M14.5 19a2 2 0 0 1 4 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </>
      );

    default:
      return (
        <>
          <rect x="5" y="3.5" width="14" height="17" rx="2" stroke="currentColor" strokeWidth="1.9" />
          <path d="M8.5 9h7M8.5 13h7M8.5 17h4" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
  }
}

export function ToolLogo({ slug, size = 'md', className }: ToolLogoProps) {
  const tone = getToolTone(slug);
  const accent = tone === 'ink' ? '#7c65f6' : '#ddd6fe';

  return (
    <div
      className={cn(
        'flex items-center justify-center shrink-0 shadow-sm text-white select-none',
        tone === 'brand'
          ? 'bg-primary ring-1 ring-primary/20'
          : 'bg-zinc-950 dark:bg-zinc-900 ring-1 ring-black/15 dark:ring-white/15',
        SIZE_CLASSES[size],
        className
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={SVG_SIZE_CLASSES[size]}
        aria-hidden="true"
      >
        <ToolArtwork slug={slug} accent={accent} />
      </svg>
    </div>
  );
}
