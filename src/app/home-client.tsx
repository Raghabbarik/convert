'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { tools as allTools, iconMap, Tool } from '@/lib/tools';
import Adsense from '@/components/adsense';
import { Header } from '@/components/header';
import {
  UploadCloud,
  Sparkles,
  Shield,
  Zap,
  Lock,
  ArrowRight,
  CheckCircle,
  HelpCircle,
  Smartphone,
  Star,
  FileText,
  Image as ImageIcon,
  ChevronRight,
  Filter,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { cn } from '@/lib/utils';
import { setTransferredFile } from '@/lib/file-transfer-store';

const categories = [
  { id: 'All', label: 'All Tools' },
  { id: 'Popular', label: 'Popular' },
  { id: 'Organize PDF', label: 'Organize PDF' },
  { id: 'Optimize PDF', label: 'Compress & Optimize' },
  { id: 'Convert to PDF', label: 'Convert to PDF' },
  { id: 'Convert from PDF', label: 'Convert from PDF' },
  { id: 'Edit PDF', label: 'Edit & Security' },
];

const popularSlugs = new Set([
  'merge-pdf',
  'split-pdf',
  'compress-pdf',
  'resize-image',
  'edit-pdf',
  'sign-pdf',
  'exam-photo-resizer',
  'passport-photo-maker',
  'qr-converter',
  'pdf-to-jpg',
  'image-to-pdf',
  'remove-pages',
  'compress-image',
  'scan-to-pdf',
  'add-watermark',
  'ocr-pdf',
]);

export function HomeClient() {
  const router = useRouter();
  const [tools, setTools] = useState<Tool[]>(allTools);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDropActive, setIsDropActive] = useState(false);
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Search and category filter
  const filterTools = (query: string, category: string) => {
    let result = allTools;

    if (category === 'Popular') {
      result = result.filter(t => popularSlugs.has(t.slug));
    } else if (category === 'Edit PDF') {
      result = result.filter(t => t.category === 'Edit PDF' || t.category === 'PDF Security');
    } else if (category !== 'All') {
      result = result.filter(t => t.category === category);
    }

    if (query.trim()) {
      const q = query.toLowerCase();
      result = result.filter(
        t =>
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.slug.toLowerCase().includes(q)
      );
    }

    setTools(result);
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    filterTools(query, selectedCategory);
  };

  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category);
    filterTools(searchQuery, category);
  };

  // Handle instant smooth scroll when switching to tools section from downside bar or URL
  useEffect(() => {
    const scrollToTools = () => {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (window.location.hash === '#tools-section' || params.get('section') === 'tools') {
          const el = document.getElementById('tools-section');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      }
    };

    const timer = setTimeout(scrollToTools, 60);
    window.addEventListener('hashchange', scrollToTools);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('hashchange', scrollToTools);
    };
  }, []);

  // Universal Drop handler
  const handleUniversalDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDropActive(false);

      const dropped = e.dataTransfer.files?.[0];
      if (dropped) {
        setDroppedFile(dropped);
      }
    },
    []
  );

  const navigateWithFile = (slug: string) => {
    if (droppedFile) {
      setTransferredFile(droppedFile);
    }
    router.push(`/${slug}`);
  };

  return (
    <>
      <Header onSearchChange={handleSearch} />

      <main className="min-h-screen">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden pt-8 pb-6 md:pt-14 md:pb-8 border-b border-border/40 bg-gradient-to-b from-background via-muted/20 to-background">
          <div className="container mx-auto px-4 md:px-6 max-w-5xl text-center space-y-4 sm:space-y-6">
            {/* Top Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary text-xs sm:text-sm font-semibold tracking-wide shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              <span>100% In-Browser & Private • No Server Limits</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight font-headline text-foreground leading-[1.15]">
              SmoothConvert — All-in-One{' '}
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary via-indigo-500 to-purple-600">
                File Studio
              </span>
            </h1>

            {/* Subtitle */}
            <p className="max-w-2xl mx-auto text-muted-foreground text-base sm:text-lg md:text-xl font-normal leading-relaxed">
              Merge, split, compress, edit, convert, and scan PDFs & images directly in your browser with SmoothConvert.
              Fast, free, and 100% private.
            </p>

            {/* UNIVERSAL QUICK-DROP BOX */}
            <div className="max-w-xl mx-auto mt-5 sm:mt-6">
              {!droppedFile ? (
                <div
                  onDragOver={e => {
                    e.preventDefault();
                    setIsDropActive(true);
                  }}
                  onDragLeave={() => setIsDropActive(false)}
                  onDrop={handleUniversalDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    'border-2 border-dashed rounded-2xl p-6 sm:p-8 cursor-pointer transition-all duration-300',
                    'bg-card/70 hover:bg-card border-border/80 hover:border-primary shadow-sm hover:shadow-md',
                    isDropActive && 'border-primary bg-primary/10 scale-[1.01]'
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={e => {
                      if (e.target.files?.[0]) setDroppedFile(e.target.files[0]);
                    }}
                  />
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                      <UploadCloud className="w-6 h-6" />
                    </div>
                    <span className="text-sm sm:text-base font-semibold text-foreground">
                      Drop any PDF or image here for instant tools
                    </span>
                    <span className="text-xs text-muted-foreground">
                      or click to browse from device
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-2xl border border-primary/30 bg-primary/5 text-left space-y-3 shadow-md animate-in fade-in zoom-in-95">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center shrink-0">
                        {droppedFile.type.includes('pdf') ? (
                          <FileText className="w-4 h-4" />
                        ) : (
                          <ImageIcon className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{droppedFile.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {(droppedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-muted-foreground"
                      onClick={() => setDroppedFile(null)}
                    >
                      Clear
                    </Button>
                  </div>

                  <p className="text-xs font-medium text-foreground">
                    What would you like to do with this file?
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {droppedFile.type.includes('pdf') ? (
                      <>
                        <Button size="sm" onClick={() => navigateWithFile('compress-pdf')} className="h-8 text-xs font-medium">
                          Compress PDF
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => navigateWithFile('edit-pdf')} className="h-8 text-xs">
                          Edit PDF
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => navigateWithFile('split-pdf')} className="h-8 text-xs">
                          Split / Extract
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => navigateWithFile('pdf-to-jpg')} className="h-8 text-xs">
                          Convert to Images
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => navigateWithFile('remove-pages')} className="h-8 text-xs">
                          Remove Pages
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => navigateWithFile('ocr-pdf')} className="h-8 text-xs">
                          OCR Text
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button size="sm" onClick={() => navigateWithFile('image-to-pdf')} className="h-8 text-xs font-medium">
                          Convert to PDF
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => navigateWithFile('resize-image')} className="h-8 text-xs">
                          Resize Photo
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => navigateWithFile('compress-image')} className="h-8 text-xs">
                          Compress Image
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => navigateWithFile('compress-image-to-size')} className="h-8 text-xs">
                          Compress to Target KB
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => navigateWithFile('host-image-to-url')} className="h-8 text-xs">
                          Host to URL
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <Adsense />

        {/* TOOLS DIRECTORY SECTION */}
        <section id="tools-section" className="container mx-auto pt-6 pb-12 px-4 md:px-6 max-w-7xl scroll-mt-20">
          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-5 sm:mb-6 no-scrollbar touch-manipulation select-none">
            {categories.map(cat => (
              <Button
                key={cat.id}
                variant={selectedCategory === cat.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleCategorySelect(cat.id)}
                className={cn(
                  'rounded-full px-4 text-xs font-medium shrink-0 touch-manipulation select-none active:scale-95 transition-all duration-75',
                  selectedCategory === cat.id && 'shadow-sm'
                )}
              >
                {cat.id === 'Popular' && <Star className="w-3.5 h-3.5 mr-1 fill-amber-400 text-amber-400" />}
                {cat.label}
              </Button>
            ))}
          </div>

          {/* Tools Grid */}
          {tools.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-6">
              {tools.map(tool => {
                const Icon = iconMap[tool.iconName];
                const isPopular = popularSlugs.has(tool.slug);

                return (
                  <Link href={`/${tool.slug}`} key={tool.slug} prefetch={isPopular} className="group touch-manipulation select-none active:scale-[0.98] transition-all duration-75">
                    <Card className="h-full border-border/60 hover:border-primary/50 hover:shadow-lg transition-all duration-300 flex flex-col bg-card hover:-translate-y-1">
                      <CardContent className="p-3 sm:p-5 flex flex-col flex-grow justify-between">
                        <div>
                          {/* Top Card Bar with Icon and Badges */}
                          <div className="flex items-start justify-between mb-2.5 sm:mb-4">
                            <div
                              className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 shadow-sm shrink-0"
                              style={{ backgroundColor: tool.color }}
                            >
                              <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                            </div>

                            <div className="flex items-center gap-1">
                              {isPopular && (
                                <Badge variant="secondary" className="text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0.5 bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20 font-medium">
                                  Popular
                                </Badge>
                              )}
                              <Badge variant="outline" className="hidden sm:inline-flex text-[10px] px-1.5 py-0.5 text-muted-foreground">
                                {tool.category.replace(' PDF', '')}
                              </Badge>
                            </div>
                          </div>

                          {/* Tool Name and Description */}
                          <h3 className="font-bold text-xs sm:text-base mb-1 sm:mb-1.5 group-hover:text-primary transition-colors flex items-center justify-between leading-snug">
                            <span className="line-clamp-1">{tool.name}</span>
                            <ChevronRight className="hidden sm:inline-block w-4 h-4 opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all text-primary shrink-0" />
                          </h3>
                          <p className="text-[11px] sm:text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                            {tool.description}
                          </p>
                        </div>

                        {/* Bottom Tag */}
                        <div className="pt-2 sm:pt-4 mt-2 sm:mt-3 border-t border-border/40 flex items-center justify-between text-[10px] sm:text-[11px] text-muted-foreground/80">
                          <span className="hidden sm:inline">Instant processing</span>
                          <span className="font-semibold text-primary group-hover:underline text-[10px] sm:text-xs ml-auto">Use Tool →</span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-20 border rounded-2xl bg-muted/20">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3 text-muted-foreground">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold mb-1">No tools found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                No tools matching &quot;{searchQuery}&quot;.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setTools(allTools);
                }}
              >
                Reset Filters
              </Button>
            </div>
          )}
        </section>

        {/* WHY SMOOTHCONVERT TRUST & FEATURES */}
        <section className="py-16 border-t border-border/50 bg-muted/30">
          <div className="container mx-auto px-4 md:px-6 max-w-6xl">
            <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold font-headline tracking-tight">
                Why Millions Choose SmoothConvert
              </h2>
              <p className="text-sm text-muted-foreground">
                Engineered with modern WebAssembly and HTML5 Canvas technology for speed and maximum privacy.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
              <Card className="border-border/60 bg-card p-4 sm:p-6 rounded-2xl shadow-sm flex flex-col justify-between">
                <div>
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-green-500/10 text-green-600 dark:text-green-400 flex items-center justify-center mb-3 sm:mb-4">
                    <Shield className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <h3 className="font-bold text-xs sm:text-base mb-1.5 sm:mb-2 text-foreground">100% Privacy Guaranteed</h3>
                  <p className="text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                    Your files are processed directly inside your web browser. Documents never touch external servers.
                  </p>
                </div>
              </Card>

              <Card className="border-border/60 bg-card p-4 sm:p-6 rounded-2xl shadow-sm flex flex-col justify-between">
                <div>
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-3 sm:mb-4">
                    <Zap className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <h3 className="font-bold text-xs sm:text-base mb-1.5 sm:mb-2 text-foreground">Blazing Fast Execution</h3>
                  <p className="text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                    Zero upload wait time and zero download bottlenecks. File tools finish in milliseconds on your device.
                  </p>
                </div>
              </Card>

              <Card className="border-border/60 bg-card p-4 sm:p-6 rounded-2xl shadow-sm flex flex-col justify-between">
                <div>
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-3 sm:mb-4">
                    <Smartphone className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <h3 className="font-bold text-xs sm:text-base mb-1.5 sm:mb-2 text-foreground">Works on Any Device</h3>
                  <p className="text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                    Fully responsive for mobile phones, tablets, Mac, Windows, and Linux. No software installation needed.
                  </p>
                </div>
              </Card>

              <Card className="border-border/60 bg-card p-4 sm:p-6 rounded-2xl shadow-sm flex flex-col justify-between">
                <div>
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3 sm:mb-4">
                    <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <h3 className="font-bold text-xs sm:text-base mb-1.5 sm:mb-2 text-foreground">100% Free & Unlimited</h3>
                  <p className="text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                    No subscription fees, no sign-up gates, and no watermarks. Convert, merge, and edit without limits.
                  </p>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* FREQUENTLY ASKED QUESTIONS */}
        <section className="container mx-auto py-16 px-4 md:px-6 max-w-4xl">
          <div className="text-center mb-10 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold font-headline tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-sm text-muted-foreground">
              Everything you need to know about using SmoothConvert.
            </p>
          </div>

          <Accordion type="single" collapsible className="w-full space-y-3">
            <AccordionItem value="privacy" className="border rounded-xl px-4 bg-card">
              <AccordionTrigger className="text-sm font-semibold hover:no-underline">
                Are my documents and files kept private?
              </AccordionTrigger>
              <AccordionContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Yes, 100%! Unlike conventional online converters that upload your confidential files to remote servers, SmoothConvert processes files locally right inside your web browser. Your data never leaves your device.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="limits" className="border rounded-xl px-4 bg-card">
              <AccordionTrigger className="text-sm font-semibold hover:no-underline">
                Is there any file size limit or daily conversion limit?
              </AccordionTrigger>
              <AccordionContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                No! Because processing takes place on your local machine rather than costly cloud servers, you can process documents of any size with unlimited conversions completely free.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="tools" className="border rounded-xl px-4 bg-card">
              <AccordionTrigger className="text-sm font-semibold hover:no-underline">
                Which tools are supported?
              </AccordionTrigger>
              <AccordionContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                SmoothConvert includes full suites for PDF organizing (Merge, Split, Remove Pages, Extract Pages, Organize, Rotate), PDF optimization (Compress, OCR, Summarize), PDF security (Protect, Unlock, Add Watermark, Page Numbers), Image conversion (JPG, PNG, WebP), and camera document scanning!
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="payment" className="border rounded-xl px-4 bg-card">
              <AccordionTrigger className="text-sm font-semibold hover:no-underline">
                Do I need to pay or create an account?
              </AccordionTrigger>
              <AccordionContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                No subscription, credit card, or account is required to use any of the conversion tools. You can use every tool right away.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>
      </main>
    </>
  );
}
