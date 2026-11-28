import React from 'react';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  size?: number;
}

export function BrandLogo({ className, size = 36 }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0 rounded-xl shadow-sm', className)}
      aria-label="SmoothConvert Logo"
    >
      <rect width="100" height="100" rx="20" fill="#6246EA" />
      <path
        d="M68 30C68 26.6863 65.3137 24 62 24H42C35.3726 24 30 29.3726 30 36V44C30 47.3137 32.6863 50 36 50H56C62.6274 50 68 55.3726 68 62V70C68 73.3137 65.3137 76 62 76H42C38.6863 76 36 73.3137 36 70"
        stroke="white"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
