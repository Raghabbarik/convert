import { notFound } from 'next/navigation';
import { tools, iconMap } from '@/lib/tools';
import { toolSeoMap } from '@/lib/seo-data';
import { ToolClientPage } from './client-page';
import type { Metadata } from 'next';
import type { Tool } from '@/lib/tools';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Lock,
  HelpCircle,
  ArrowRight,
} from 'lucide-react';
import { Header } from '@/components/header';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const siteUrl = 'https://smoothconvert.vercel.app';

export async function generateStaticParams() {
  return tools.map(tool => ({
    tool: tool.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tool: string }>;
}): Promise<Metadata> {
  const { tool: toolSlug } = await params;
  const tool = tools.find(t => t.slug === toolSlug);

  if (!tool) {
    return {
      title: 'Tool Not Found | SmoothConvert',
      description: 'The requested file conversion tool was not found on SmoothConvert.',
    };
  }

  const seoData = toolSeoMap[tool.slug];
  const title = seoData?.seoTitle || `${tool.name} – Free Online File Tool | SmoothConvert`;
  const description =
    seoData?.metaDescription ||
    `${tool.description} Free, fast, and 100% private in-browser tool with zero server uploads.`;
  const keywords = seoData?.keywords || [tool.name.toLowerCase(), 'online tool', 'smoothconvert', 'free converter'];
  const canonicalUrl = `${siteUrl}/${tool.slug}`;

  return {
    title: {
      absolute: title,
    },
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      url: canonicalUrl,
      title,
      description,
      siteName: 'SmoothConvert',
      images: [
        {
          url: '/icon.svg',
          width: 512,
          height: 512,
          alt: `${tool.name} - SmoothConvert`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/icon.svg'],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

// We can't pass the icon component to the client component, so we pass the name.
type ClientTool = Omit<Tool, 'icon'> & { iconName: string };

export default async function ToolPage({ params }: { params: Promise<{ tool: string }> }) {
  const { tool: toolSlug } = await params;
  const tool = tools.find(t => t.slug === toolSlug);

  if (!tool) {
    notFound();
  }

  const Icon = iconMap[tool.iconName];
  if (!Icon) {
    console.error(`Icon not found for tool: ${tool.name}`);
    return notFound();
  }

  const seoData = toolSeoMap[tool.slug];

  const clientTool: ClientTool = {
    slug: tool.slug,
    name: tool.name,
    description: tool.description,
    iconName: tool.iconName,
    accept: tool.accept,
    category: tool.category,
    color: tool.color,
  };

  // Select related tools based on curated seoData or category fallback
  const relatedSlugs = seoData?.relatedSlugs || [];
  const relatedTools = relatedSlugs.length > 0
    ? relatedSlugs.map(s => tools.find(t => t.slug === s)).filter((t): t is Tool => Boolean(t))
    : tools.filter(t => t.slug !== tool.slug && t.category === tool.category).slice(0, 4);

  // Structured Data Schemas
  const pageUrl = `${siteUrl}/${tool.slug}`;

  const webAppJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: `${tool.name} - SmoothConvert`,
    url: pageUrl,
    description: seoData?.metaDescription || tool.description,
    applicationCategory: 'UtilityApplication',
    operatingSystem: 'All',
    browserRequirements: 'Requires JavaScript. Requires HTML5.',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    featureList: seoData?.features.map(f => f.title) || [
      '100% In-Browser Processing',
      'Zero Server Uploads',
      'Instant Conversion Speed',
    ],
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: siteUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: tool.category,
        item: `${siteUrl}/#${encodeURIComponent(tool.category)}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: tool.name,
        item: pageUrl,
      },
    ],
  };

  const faqJsonLd = seoData?.faqs && seoData.faqs.length > 0
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: seoData.faqs.map(faq => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      }
    : null;

  return (
    <>
      {/* Structured Data Scripts */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}

      <Header />
      <main className="container mx-auto pt-4 pb-28 md:py-12 px-4 md:px-6 max-w-5xl">
        {/* Breadcrumb Navigation - Hidden on mobile phone format for clean UI */}
        <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground mb-6">
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-muted-foreground/80">{tool.category}</span>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-foreground">{tool.name}</span>
        </nav>

        {/* Back Link and Header */}
        <header className="text-center mb-8">
          <div
            className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-2xl flex items-center justify-center mb-4 shadow-md transition-transform hover:scale-105"
            style={{ backgroundColor: tool.color }}
          >
            <Icon className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight mb-3 font-headline">
            {seoData?.h1 || tool.name}
          </h1>
          <p className="max-w-2xl mx-auto text-muted-foreground text-sm sm:text-base leading-relaxed">
            {seoData?.subtitle || tool.description}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 mt-4 text-xs font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4" /> 100% In-Browser Privacy
            </span>
            <span className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
              <Zap className="w-4 h-4" /> Zero Upload Wait Time
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
              <CheckCircle2 className="w-4 h-4" /> No File Limits & Free
            </span>
          </div>
        </header>

        {/* Main Interactive Tool Client Area */}
        <div className="max-w-3xl mx-auto mb-16">
          <ToolClientPage tool={clientTool} />
        </div>

        {/* SEO SECTION 1: HOW TO USE (STEP-BY-STEP) */}
        {seoData?.howToSteps && (
          <section className="border-t border-border/60 pt-12 pb-8 max-w-4xl mx-auto" aria-labelledby="howto-heading">
            <div className="text-center mb-8 space-y-2">
              <h2 id="howto-heading" className="text-2xl sm:text-3xl font-bold font-headline tracking-tight">
                How to Use {tool.name} in 3 Simple Steps
              </h2>
              <p className="text-sm text-muted-foreground max-w-lg mx-auto">
                Follow this quick guide to process your files securely in seconds.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-5">
              {seoData.howToSteps.map(step => (
                <Card key={step.step} className="border-border/60 bg-card hover:border-primary/40 transition-colors">
                  <CardContent className="p-3.5 sm:p-5">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xs sm:text-sm mb-2 sm:mb-3">
                      {step.step}
                    </div>
                    <h3 className="font-semibold text-xs sm:text-base mb-1 sm:mb-2">{step.title}</h3>
                    <p className="text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                      {step.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* SEO SECTION 2: KEY FEATURES & TECHNICAL ADVANTAGES */}
        {seoData?.features && (
          <section className="pt-8 pb-12 max-w-4xl mx-auto" aria-labelledby="features-heading">
            <div className="text-center mb-8 space-y-2">
              <h2 id="features-heading" className="text-2xl sm:text-3xl font-bold font-headline tracking-tight">
                Key Features of SmoothConvert {tool.name}
              </h2>
              <p className="text-sm text-muted-foreground max-w-lg mx-auto">
                Engineered for speed, privacy, and desktop-grade output fidelity.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-5">
              {seoData.features.map((feat, idx) => (
                <div key={idx} className="p-3.5 sm:p-5 rounded-xl border border-border/60 bg-muted/20 flex flex-col sm:flex-row gap-2.5 sm:gap-4">
                  <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-xs sm:text-base mb-1">{feat.title}</h3>
                    <p className="text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* SEO SECTION 3: PRIVACY & ZERO SERVER UPLOAD GUARANTEE */}
        <section className="my-8 max-w-4xl mx-auto">
          <Card className="border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/10 p-6 sm:p-8 rounded-2xl">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1.5 flex-1">
                <h3 className="font-bold text-lg text-foreground">
                  100% In-Browser Privacy Guarantee
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Unlike traditional conversion platforms, SmoothConvert executes all operations entirely in your local web browser using client-side WebAssembly and modern web APIs. Your sensitive documents, financial spreadsheets, and personal images are never uploaded to any remote server or stored in any cloud database. When you close or refresh this tab, all processed file data is instantly released from your device memory.
                </p>
              </div>
            </div>
          </Card>
        </section>

        {/* SEO SECTION 4: FREQUENTLY ASKED QUESTIONS */}
        {seoData?.faqs && seoData.faqs.length > 0 && (
          <section className="pt-8 pb-12 max-w-4xl mx-auto" aria-labelledby="faq-heading">
            <div className="text-center mb-8 space-y-2">
              <h2 id="faq-heading" className="text-2xl sm:text-3xl font-bold font-headline tracking-tight flex items-center justify-center gap-2">
                <HelpCircle className="w-6 h-6 text-primary" />
                Frequently Asked Questions
              </h2>
              <p className="text-sm text-muted-foreground max-w-lg mx-auto">
                Got questions about {tool.name}? Find quick answers below.
              </p>
            </div>

            <Accordion type="single" collapsible className="w-full space-y-3">
              {seoData.faqs.map((faq, idx) => (
                <AccordionItem
                  key={idx}
                  value={`item-${idx}`}
                  className="border border-border/60 rounded-xl px-5 bg-card hover:border-primary/30 transition-colors"
                >
                  <AccordionTrigger className="text-sm sm:text-base font-semibold hover:no-underline text-left py-4">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed pb-4">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        )}

        {/* SEO SECTION 5: RELATED CONVERSION TOOLS INTERNAL LINKING */}
        {relatedTools.length > 0 && (
          <nav aria-label="Related Tools" className="border-t border-border/60 pt-12 mt-8 max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-lg font-headline flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Related Conversion Tools
              </h3>
              <Button variant="ghost" size="sm" asChild className="text-xs">
                <Link href="/" className="inline-flex items-center gap-1">
                  Browse All Tools <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">
              {relatedTools.map(rel => {
                const RelIcon = iconMap[rel.iconName];
                return (
                  <Link href={`/${rel.slug}`} key={rel.slug} className="group">
                    <Card className="h-full border-border/60 hover:border-primary/50 hover:shadow-md transition-all">
                      <CardContent className="p-3 sm:p-4 flex flex-col justify-between h-full">
                        <div className="flex items-center gap-2.5 sm:gap-3 mb-1.5 sm:mb-2">
                          <div
                            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-white shrink-0 group-hover:scale-105 transition-transform"
                            style={{ backgroundColor: rel.color }}
                          >
                            <RelIcon className="w-4 h-4" />
                          </div>
                          <span className="font-semibold text-xs sm:text-sm group-hover:text-primary transition-colors line-clamp-1">
                            {rel.name}
                          </span>
                        </div>
                        <p className="text-[10px] sm:text-[11px] text-muted-foreground line-clamp-2">
                          {rel.description}
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </main>
    </>
  );
}
