import type { Metadata } from 'next';
import { Header } from '@/components/header';
import { Card, CardContent } from '@/components/ui/card';
import { ShieldCheck, Lock, EyeOff, ServerOff, Clock } from 'lucide-react';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy | SmoothConvert',
  description:
    'Learn how SmoothConvert protects your data. All conversions occur 100% client-side in your browser. Files never touch our servers.',
  alternates: {
    canonical: '/privacy',
  },
};

export default function PrivacyPolicyPage() {
  const lastUpdated = 'November 28, 2026';

  return (
    <>
      <Header />
      <div className="container mx-auto py-12 px-4 md:px-6 max-w-4xl">
        <div className="text-center mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>100% Client-Side Privacy Guarantee</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight font-headline">
            Privacy Policy
          </h1>
          <p className="text-sm text-muted-foreground">
            Last Updated: {lastUpdated}
          </p>
        </div>

        {/* Highlight Card */}
        <Card className="border-primary/30 bg-primary/5 mb-10">
          <CardContent className="p-6 sm:p-8 space-y-4">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <ServerOff className="w-5 h-5 text-primary" />
              The SmoothConvert Zero-Upload Architecture
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Unlike traditional online converters that upload your documents to cloud servers, 
              <strong> SmoothConvert operates 100% inside your web browser</strong> using client-side 
              technologies (WebAssembly, HTML5 Canvas, and JavaScript). Your files, images, and text 
              <strong> never leave your device</strong>, are never transmitted over the network, and 
              are never stored on any remote disk.
            </p>
          </CardContent>
        </Card>

        <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8 text-sm leading-relaxed text-muted-foreground">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">1. Information We Do Not Collect</h2>
            <p>
              Because all document conversions happen locally on your computer or mobile device:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>We do <strong>not</strong> upload, view, read, or copy your files.</li>
              <li>We do <strong>not</strong> log or store document metadata, filenames, or file sizes.</li>
              <li>We do <strong>not</strong> maintain a database of user files or conversion history.</li>
              <li>When you close the browser tab or click &quot;Convert Another File&quot;, all temporary memory buffers are permanently erased.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">2. Local Storage Usage</h2>
            <p>
              SmoothConvert uses standard browser local storage solely for user experience preferences:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><code>smoothconvert-theme</code>: Remembers whether you prefer Dark or Light display mode.</li>
              <li>In-memory session buffer: Carries a dropped file from the home page drop-zone to the destination tool without re-uploading. This buffer exists only in volatile browser memory.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">3. Google AdSense & Third-Party Cookies</h2>
            <p>
              SmoothConvert is 100% free with no subscription fees or account requirements. To support hosting and maintenance, we partner with Google AdSense:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Third-party vendors, including Google, use cookies to serve ads based on prior visits to this website or other websites on the internet.</li>
              <li>Google&apos;s use of advertising cookies enables it and its partners to serve ads based on your visit to our site and/or other sites on the Internet.</li>
              <li>Users may opt out of personalized advertising by visiting <Link href="https://www.google.com/settings/ads" target="_blank" rel="noreferrer" className="text-primary underline">Google Ads Settings</Link>.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">4. Compliance with Global Privacy Regulations</h2>
            <p>
              Because SmoothConvert does not collect, process, or store personal documents or identifying data, our platform is natively compliant with the European General Data Protection Regulation (GDPR), the California Consumer Privacy Act (CCPA), and HIPAA document privacy requirements.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">5. Contact Us</h2>
            <p>
              If you have any questions or feedback regarding our privacy practices, please contact us at <Link href="/contact" className="text-primary underline">our contact page</Link> or email us at <code>support@smoothconvert.com</code>.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
