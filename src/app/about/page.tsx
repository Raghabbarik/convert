import type { Metadata } from 'next';
import { Header } from '@/components/header';
import { Card, CardContent } from '@/components/ui/card';
import { Sparkles, Shield, Cpu, Zap, Heart, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About Us | SmoothConvert',
  description:
    'Learn about SmoothConvert, the next-generation private file studio that processes documents directly on your device with zero server uploads.',
  alternates: {
    canonical: '/about',
  },
};

export default function AboutPage() {
  return (
    <>
      <Header />
      <div className="container mx-auto py-12 px-4 md:px-6 max-w-4xl space-y-12">
        {/* Header */}
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Built for Speed, Privacy & Simplicity</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight font-headline">
            About SmoothConvert
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
            SmoothConvert is a free, all-in-one file studio engineered to give you complete control over your PDFs and images without sacrificing your privacy or waiting in cloud queues.
          </p>
        </div>

        {/* Core Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-border/80 bg-card/60">
            <CardContent className="p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Shield className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold">100% Private</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Your confidential documents, financial forms, and contracts never leave your browser. Zero cloud uploads and zero server storage.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/80 bg-card/60">
            <CardContent className="p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Zap className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold">Blazing Fast</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Powered by your computer&apos;s local hardware via WebAssembly. Conversions execute instantaneously with no upload lag or server queues.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/80 bg-card/60">
            <CardContent className="p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Heart className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold">Always Free</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                No sign-up barriers, no credit cards, and no daily limits. SmoothConvert is designed to be accessible to students, professionals, and teams worldwide.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Story Section */}
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <h2 className="text-2xl font-bold font-headline text-foreground">Why We Built SmoothConvert</h2>
          <p>
            Most online file converters force users to upload their sensitive files to unknown remote servers. Traditional sites impose arbitrary daily limits, require email registrations, or throttle download speeds behind paywalls.
          </p>
          <p>
            We believed there was a better way: with modern web technologies like WebAssembly, modern JavaScript PDF parsing engines, and HTML5 Canvas, everyday file conversions can run entirely within the user&apos;s browser. SmoothConvert was built to prove that you don&apos;t need to trade your document privacy for convenient online tools.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {[
              'Comprehensive PDF tools (merge, split, compress, watermark, edit)',
              'High-fidelity document conversions (Word, Excel, PPT to PDF)',
              'Professional image optimization (resize, compress, WebP/JPG/PNG)',
              'Live visual previews before conversion',
              'Direct file downloads with optional ZIP archives',
              'Full mobile and tablet responsiveness',
            ].map(item => (
              <div key={item} className="flex items-start gap-2 text-xs text-foreground">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="p-8 rounded-2xl bg-gradient-to-r from-primary/10 via-indigo-500/10 to-purple-500/10 border border-primary/20 text-center space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold font-headline text-foreground">
            Ready to convert documents privately?
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            Choose from over 30 free tools with zero file size limits and zero registration requirements.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-md hover:shadow-lg transition-all"
          >
            <span>Explore All Tools</span>
            <Sparkles className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </>
  );
}
