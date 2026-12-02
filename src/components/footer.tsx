import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { BrandLogo } from '@/components/brand-logo';

export function Footer() {
  const currentYear = new Date().getFullYear();
  return (
    <footer className="bg-muted/40 border-t border-border/80 mt-16">
      <div className="container mx-auto px-4 md:px-6 py-12">
        <div className="grid gap-8 lg:grid-cols-5">
          {/* Brand & Mission Statement */}
          <div className="lg:col-span-1 space-y-4">
            <Link href="/" className="flex items-center gap-2.5 group">
              <BrandLogo size={32} className="w-8 h-8 group-hover:scale-105 transition-transform" />
              <span className="font-extrabold text-xl tracking-tight">
                <span>Smooth</span>
                <span className="text-primary bg-clip-text text-transparent bg-gradient-to-r from-primary to-indigo-500">
                  Convert
                </span>
              </span>
            </Link>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Your free, private, and all-in-one in-browser file studio. Rebuild, convert, organize, and compress PDFs and images with zero server uploads.
            </p>

            {/* Official Website QR Code & Direct Link */}
            <div className="inline-flex items-center gap-3 p-2.5 rounded-xl border border-border/70 bg-card/80 shadow-xs">
              <div className="w-16 h-16 rounded-lg bg-white p-1 border border-border/50 shrink-0">
                <img
                  src="/smoothconvert-qr.png"
                  alt="SmoothConvert Website QR Code"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-semibold text-foreground leading-tight">
                  Scan QR or Visit Website
                </p>
                <a
                  href="https://smoothconvert.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline break-all"
                >
                  <span>https://smoothconvert.vercel.app</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            </div>
          </div>

          {/* 4 Tool Sections: Shown in 2 columns on phone, 4 columns on tablet & desktop */}
          <div className="grid grid-cols-2 gap-6 sm:gap-8 md:grid-cols-4 lg:col-span-4">
            {/* Section 1: Organize PDF */}
            <div>
              <h4 className="font-semibold text-xs tracking-wider uppercase text-foreground mb-3">
                Organize PDF
              </h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li><Link href="/merge-pdf" className="hover:text-foreground transition-colors">Merge PDF</Link></li>
                <li><Link href="/split-pdf" className="hover:text-foreground transition-colors">Split PDF</Link></li>
                <li><Link href="/remove-pages" className="hover:text-foreground transition-colors">Remove Pages</Link></li>
                <li><Link href="/extract-pages" className="hover:text-foreground transition-colors">Extract Pages</Link></li>
                <li><Link href="/organize-pdf" className="hover:text-foreground transition-colors">Organize Pages</Link></li>
                <li><Link href="/scan-to-pdf" className="hover:text-foreground transition-colors">Scan to PDF</Link></li>
              </ul>
            </div>

            {/* Section 2: Convert & Optimize */}
            <div>
              <h4 className="font-semibold text-xs tracking-wider uppercase text-foreground mb-3">
                Convert & Optimize
              </h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li><Link href="/compress-pdf" className="hover:text-foreground transition-colors">Compress PDF</Link></li>
                <li><Link href="/compress-image" className="hover:text-foreground transition-colors">Compress Image</Link></li>
                <li><Link href="/resize-image" className="hover:text-foreground transition-colors">Resize Image</Link></li>
                <li><Link href="/pdf-to-jpg" className="hover:text-foreground transition-colors">PDF to JPG</Link></li>
                <li><Link href="/jpg-to-pdf" className="hover:text-foreground transition-colors">JPG to PDF</Link></li>
                <li><Link href="/pdf-to-word" className="hover:text-foreground transition-colors">PDF to Word</Link></li>
                <li><Link href="/word-to-pdf" className="hover:text-foreground transition-colors">Word to PDF</Link></li>
                <li><Link href="/excel-to-pdf" className="hover:text-foreground transition-colors">Excel to PDF</Link></li>
                <li><Link href="/ocr-pdf" className="hover:text-foreground transition-colors">OCR Text Extractor</Link></li>
              </ul>
            </div>

            {/* Section 3: Security & Edit */}
            <div>
              <h4 className="font-semibold text-xs tracking-wider uppercase text-foreground mb-3">
                Security & Edit
              </h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li><Link href="/edit-pdf" className="hover:text-foreground transition-colors">Edit PDF</Link></li>
                <li><Link href="/rotate-pdf" className="hover:text-foreground transition-colors">Rotate PDF</Link></li>
                <li><Link href="/add-page-numbers" className="hover:text-foreground transition-colors">Add Page Numbers</Link></li>
                <li><Link href="/add-watermark" className="hover:text-foreground transition-colors">Add Watermark</Link></li>
                <li><Link href="/protect-pdf" className="hover:text-foreground transition-colors">Protect PDF</Link></li>
                <li><Link href="/unlock-pdf" className="hover:text-foreground transition-colors">Unlock PDF</Link></li>
                <li><Link href="/summarize-pdf" className="hover:text-foreground transition-colors">AI Summarize PDF</Link></li>
              </ul>
            </div>

            {/* Section 4: Company & Trust */}
            <div>
              <h4 className="font-semibold text-xs tracking-wider uppercase text-foreground mb-3">
                Company & Trust
              </h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li><Link href="/about" className="hover:text-foreground transition-colors">About Us</Link></li>
                <li><Link href="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link></li>
                <li><Link href="/contact" className="hover:text-foreground transition-colors">Contact Support</Link></li>
                <li className="pt-2 text-[11px] text-primary font-medium">🔒 100% In-Browser Privacy</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom copyright & legal links bar */}
        <div className="mt-12 border-t border-border/60 pt-6 flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground gap-4 pb-20 sm:pb-0">
          <p>
            &copy; {currentYear} SmoothConvert. All rights reserved. Zero server uploads. • Powered by{' '}
            <a
              href="https://www.raghabportfolio.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary hover:underline underline-offset-2"
            >
              Raghab
            </a>
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">Terms</Link>
            <Link href="/about" className="hover:text-foreground transition-colors">About</Link>
            <Link href="/contact" className="hover:text-foreground transition-colors">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
