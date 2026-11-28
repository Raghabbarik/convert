import Link from 'next/link';
import { Github, Twitter as XIcon, Sparkles } from 'lucide-react';

export function Footer() {
  const currentYear = new Date().getFullYear();
  return (
    <footer className="bg-muted/40 border-t border-border/80 mt-16">
      <div className="container mx-auto px-4 md:px-6 py-12">
        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          <div className="lg:col-span-1 space-y-4">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-indigo-500 flex items-center justify-center text-white shadow-sm">
                <Sparkles className="w-4 h-4" />
              </div>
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
            <div className="flex space-x-3 pt-1">
              <Link href="https://github.com" target="_blank" rel="noreferrer" aria-label="GitHub" className="text-muted-foreground hover:text-foreground">
                <Github className="h-4 w-4" />
              </Link>
              <Link href="https://twitter.com" target="_blank" rel="noreferrer" aria-label="Twitter" className="text-muted-foreground hover:text-foreground">
                <XIcon className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-xs tracking-wider uppercase text-foreground mb-3">Organize PDF</h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li><Link href="/merge-pdf" className="hover:text-foreground transition-colors">Merge PDF</Link></li>
              <li><Link href="/split-pdf" className="hover:text-foreground transition-colors">Split PDF</Link></li>
              <li><Link href="/remove-pages" className="hover:text-foreground transition-colors">Remove Pages</Link></li>
              <li><Link href="/extract-pages" className="hover:text-foreground transition-colors">Extract Pages</Link></li>
              <li><Link href="/organize-pdf" className="hover:text-foreground transition-colors">Organize Pages</Link></li>
              <li><Link href="/scan-to-pdf" className="hover:text-foreground transition-colors">Scan to PDF</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-xs tracking-wider uppercase text-foreground mb-3">Convert & Optimize</h4>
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

          <div>
            <h4 className="font-semibold text-xs tracking-wider uppercase text-foreground mb-3">Security & Edit</h4>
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

          <div>
            <h4 className="font-semibold text-xs tracking-wider uppercase text-foreground mb-3">Company & Trust</h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li><Link href="/about" className="hover:text-foreground transition-colors">About Us</Link></li>
              <li><Link href="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link></li>
              <li><Link href="/contact" className="hover:text-foreground transition-colors">Contact Support</Link></li>
              <li className="pt-2 text-[11px] text-primary font-medium">🔒 100% In-Browser Privacy</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-border/60 pt-6 flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground gap-4">
          <p>&copy; {currentYear} SmoothConvert. All rights reserved. Zero server uploads.</p>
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
