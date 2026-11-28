import type { Metadata } from 'next';
import { Header } from '@/components/header';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms of Service | SmoothConvert',
  description:
    'Terms of service and acceptable use agreement for SmoothConvert online document conversion and editing tools.',
  alternates: {
    canonical: '/terms',
  },
};

export default function TermsPage() {
  const lastUpdated = 'November 28, 2026';

  return (
    <>
      <Header />
      <div className="container mx-auto py-12 px-4 md:px-6 max-w-4xl">
        <div className="text-center mb-10 space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight font-headline">
            Terms of Service
          </h1>
          <p className="text-sm text-muted-foreground">
            Effective Date: {lastUpdated}
          </p>
        </div>

        <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8 text-sm leading-relaxed text-muted-foreground">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">1. Acceptance of Terms</h2>
            <p>
              By accessing and using SmoothConvert (&quot;the Service&quot;), available at 
              <code>https://swiftconvert-five.vercel.app/</code>, you agree to be bound by these Terms of Service. 
              If you do not agree with any part of these terms, you should immediately cease use of the Service.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">2. Permitted Use</h2>
            <p>
              SmoothConvert provides free, client-side document utilities (merging, splitting, compression, format conversions, watermarking, OCR, and editing). You may use our service for both personal and commercial purposes subject to the following conditions:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>You agree not to use the Service for any unlawful purpose or in violation of any applicable local, national, or international regulations.</li>
              <li>You may not attempt to reverse engineer, disrupt, overload, or attack the website infrastructure or distribution endpoints.</li>
              <li>You are solely responsible for ensuring you have the legal right and permission to convert or modify any documents you process through the Service.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">3. Ownership of Content</h2>
            <p>
              <strong>You retain 100% ownership and copyright of all documents and images you process.</strong> Because SmoothConvert runs in-browser and never stores your files on our servers, we do not inspect, claim, license, or retain any rights to your content.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">4. Disclaimer of Warranties</h2>
            <p>
              The Service is provided on an &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; basis without warranties of any kind, whether express or implied. While we strive to provide the highest-fidelity PDF and image conversion engines, SmoothConvert does not warrant that conversions will be completely error-free or that the service will operate uninterrupted.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">5. Limitation of Liability</h2>
            <p>
              In no event shall SmoothConvert, its developers, or affiliates be liable for any direct, indirect, incidental, consequential, or punitive damages arising from the use of, or inability to use, this Service or any converted output.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">6. Modifications to Terms</h2>
            <p>
              We reserve the right to revise or update these Terms of Service at any time. Changes will be posted to this page with an updated effective date. Continued use of the platform after changes constitutes acceptance of the modified terms.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">7. Questions</h2>
            <p>
              Questions regarding these terms may be submitted through our <Link href="/contact" className="text-primary underline">contact page</Link>.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
