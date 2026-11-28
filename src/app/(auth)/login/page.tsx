'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { BrandLogo } from '@/components/brand-logo';
import { CheckCircle2, ArrowRight, ShieldCheck, Zap } from 'lucide-react';

export default function LoginPage() {
  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-200px)] py-12 px-4">
      <Card className="mx-auto max-w-md w-full border-border/80 shadow-lg text-center p-6 space-y-4">
        <div className="flex justify-center mb-2">
          <BrandLogo size={48} className="w-12 h-12 shadow-md shadow-primary/20" />
        </div>
        <CardHeader className="p-0 space-y-1">
          <CardTitle className="text-2xl font-bold font-headline">No Login Needed!</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            SmoothConvert is 100% free and open for everyone. You do not need to create an account or sign in to use any of our tools.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 space-y-4">
          <div className="p-4 rounded-xl bg-muted/40 text-left text-xs space-y-2.5 text-muted-foreground border border-border/50">
            <div className="flex items-center gap-2 text-foreground font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>All 31 conversion and PDF tools are completely free</span>
            </div>
            <div className="flex items-center gap-2 text-foreground font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>100% private in-browser client-side processing</span>
            </div>
            <div className="flex items-center gap-2 text-foreground font-medium">
              <Zap className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Instant conversions with zero waiting queues</span>
            </div>
          </div>
          <Button asChild size="lg" className="w-full gap-2">
            <Link href="/">
              Explore All Tools <ArrowRight className="w-4 h-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
