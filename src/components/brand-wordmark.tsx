import React from 'react';
import { cn } from '@/lib/utils';

interface BrandWordmarkProps {
  className?: string;
}

/**
 * Consistent app wordmark using SmoothConvert's Roboto Slab brand typeface (`font-logo`)
 * across all Android app & website surfaces.
 */
export function BrandWordmark({ className }: BrandWordmarkProps) {
  return (
    <span className={cn('font-logo font-bold tracking-tight', className)}>
      <span className="text-foreground">Smooth</span>
      <span className="text-primary">Convert</span>
    </span>
  );
}
