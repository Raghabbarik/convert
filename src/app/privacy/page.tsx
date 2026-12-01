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
  const lastUpdated = 'December 1, 2026';

  return (
    <>
      <Header />
      <div className="container mx-auto py-12 px-4 md:px-6 max-w-4xl">
        <div className="text-center mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Privacy-First Document Processing</span>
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
              On-Device Processing Architecture
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              SmoothConvert processes PDF editing, merging, splitting, compression, OCR, image resizing, and document scanning <strong>directly on your device</strong> using local browser and mobile technologies. For those tools, your documents remain strictly on your device. Only the optional <strong>Image / PDF to QR (Secure Cloud)</strong> feature transmits the user-selected file (≤ 2MB) over HTTPS to cloud storage solely so a scannable link can be generated.
            </p>
          </CardContent>
        </Card>

        <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8 text-sm leading-relaxed text-muted-foreground">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">1. Information Handling & Device Permissions</h2>
            <p>
              SmoothConvert does not require user registration, accounts, or sign-in. Permissions are requested only when needed for specific features:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Local Document Tools:</strong> Files you merge, split, compress, edit, or convert are processed locally in temporary device memory and are cleared when you close the tool.</li>
              <li><strong>Camera Permission (Optional):</strong> Used strictly when you open the Document Scanner or QR Scanner to capture pages or scan codes. Camera frames are processed locally and never recorded.</li>
              <li><strong>Notifications Permission (Optional):</strong> Used on Android only to notify you when a converted file finishes saving to your device Downloads folder.</li>
              <li><strong>Optional Cloud QR Sharing:</strong> If you upload an image or PDF in the <em>Image / PDF to QR</em> tab, the compressed file is stored over encrypted HTTPS so anyone scanning your QR code can view or download that file.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">2. Local Storage Usage</h2>
            <p>
              SmoothConvert uses standard local storage solely for app preferences:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><code>smoothconvert-theme</code>: Remembers whether you prefer Dark or Light display mode.</li>
              <li>In-memory session buffer: Temporarily passes a selected file from the home drop-zone to the chosen tool without re-uploading.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">3. Advertising (Google AdMob & Advertising ID)</h2>
            <p>
              SmoothConvert is free to use and supported by advertisements served through Google AdMob (in the Android mobile app):
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Google AdMob may collect and process device identifiers (including the Android Advertising ID / <code>AD_ID</code>), IP address, app interaction data, and diagnostic information to serve and measure ads.</li>
              <li>Data collected by AdMob is encrypted in transit and governed by <Link href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" className="text-primary underline">Google&apos;s Privacy Policy</Link>.</li>
              <li>You can opt out of personalized advertising on Android anytime via <strong>Settings &gt; Google &gt; Ads &gt; Delete advertising ID</strong> or reset your Advertising ID, or through <Link href="https://www.google.com/settings/ads" target="_blank" rel="noreferrer" className="text-primary underline">Google Ads Settings</Link>.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">4. Children&apos;s Privacy</h2>
            <p>
              SmoothConvert is a general-audience productivity utility and is not directed at children under 13. We do not knowingly collect personal information from children.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">5. Contact Us</h2>
            <p>
              If you have any questions or privacy requests, please contact us via <Link href="/contact" className="text-primary underline">our contact page</Link> or email us at <code>support@smoothconvert.com</code>.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
