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
import { ArrowRight, ShieldCheck, Lock, Sparkles } from 'lucide-react';

export default function ProfilePage() {
  return (
    <div className="container mx-auto py-12 px-4 md:px-6 max-w-xl">
      <Card className="border-border/80 shadow-lg text-center p-6 space-y-4">
        <div className="flex justify-center mb-2">
          <BrandLogo size={48} className="w-12 h-12 shadow-md shadow-primary/20" />
        </div>
        <CardHeader className="p-0 space-y-1">
          <CardTitle className="text-2xl font-bold font-headline">Private In-Browser Session</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            SmoothConvert is built from the ground up for total privacy without accounts or cloud storage profiles.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 space-y-4">
          <div className="p-4 rounded-xl bg-muted/40 text-left text-xs space-y-2.5 text-muted-foreground border border-border/50">
            <div className="flex items-center gap-2 text-foreground font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Files stay strictly on your local device</span>
            </div>
            <div className="flex items-center gap-2 text-foreground font-medium">
              <Lock className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Zero server uploads or tracking cookies</span>
            </div>
            <div className="flex items-center gap-2 text-foreground font-medium">
              <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Session memory is wiped as soon as you close the tab</span>
            </div>
          </div>
          <Button asChild size="lg" className="w-full gap-2">
            <Link href="/">
              Go to Home Studio <ArrowRight className="w-4 h-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
