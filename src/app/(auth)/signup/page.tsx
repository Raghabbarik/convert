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
import { CheckCircle2, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';

export default function SignupPage() {
  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-200px)] py-12 px-4">
      <Card className="mx-auto max-w-md w-full border-border/80 shadow-lg text-center p-6 space-y-4">
        <div className="flex justify-center mb-2">
          <BrandLogo size={48} className="w-12 h-12 shadow-md shadow-primary/20" />
        </div>
        <CardHeader className="p-0 space-y-1">
          <CardTitle className="text-2xl font-bold font-headline">Zero Signup Required</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Enjoy full, unrestricted access to all file manipulation and conversion tools right now without registration.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 space-y-4">
          <div className="p-4 rounded-xl bg-muted/40 text-left text-xs space-y-2.5 text-muted-foreground border border-border/50">
            <div className="flex items-center gap-2 text-foreground font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>No email, password, or verification needed</span>
            </div>
            <div className="flex items-center gap-2 text-foreground font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Zero telemetry and zero data retention</span>
            </div>
            <div className="flex items-center gap-2 text-foreground font-medium">
              <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Unlimited conversions directly on your device</span>
            </div>
          </div>
          <Button asChild size="lg" className="w-full gap-2">
            <Link href="/">
              Start Converting Now <ArrowRight className="w-4 h-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
