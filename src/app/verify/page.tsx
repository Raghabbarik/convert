import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '@/components/header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/brand-logo';
import { CertificateScanner } from '@/components/certificate-scanner';
import { decodeAndVerifyCertificate } from '@/lib/certificate-crypto';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  FileText,
  User,
  Calendar,
  Building,
  QrCode,
  ArrowRight,
  ExternalLink,
  Printer,
  Lock,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Stateless Certificate Verification | SmoothConvert',
  description: 'Instant cryptographic verification of official certificates using HMAC-SHA256 signatures. 100% database-free and tamper-proof.',
  robots: {
    index: false,
    follow: true,
  },
};

interface VerifyPageProps {
  searchParams: Promise<{
    data?: string;
    sig?: string;
  }>;
}

export default async function VerifyPage({ searchParams }: VerifyPageProps) {
  const resolvedParams = await searchParams;
  const { data, sig } = resolvedParams;

  const hasParams = Boolean(data && sig);
  const verificationResult = hasParams ? decodeAndVerifyCertificate(data!, sig!) : null;

  return (
    <>
      <Header />

      <main className="min-h-screen bg-muted/20 pt-6 pb-28 px-4 sm:px-6 sm:py-14">
        <div className="container mx-auto max-w-2xl space-y-6">
          {/* Top Verification Header */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-1">
              <Lock className="w-3.5 h-3.5" />
              <span>Stateless HMAC Cryptographic Verification</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-headline tracking-tight text-foreground">
              Official Document Verification
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
              Cryptographically verified directly against the embedded HMAC signature without database storage.
            </p>
          </div>

          {/* SCENARIO 1: VALID SIGNED CERTIFICATE */}
          {hasParams && verificationResult?.isValid && verificationResult.certificate && (
            <Card className="border-2 border-emerald-500/40 bg-card shadow-xl overflow-hidden rounded-2xl">
              {/* Green Verified Header Banner */}
              <div className="bg-emerald-600 text-white p-6 sm:p-8 text-center relative overflow-hidden">
                <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
                  <ShieldCheck className="w-48 h-48" />
                </div>

                <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md text-white flex items-center justify-center mx-auto mb-3 shadow-inner">
                  <CheckCircle2 className="w-10 h-10 text-white" />
                </div>

                <Badge className="bg-emerald-700/80 hover:bg-emerald-700 text-white border-0 text-xs px-3 py-1 mb-2">
                  100% Cryptographically Authentic
                </Badge>

                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                  Verified Document
                </h2>
                <p className="text-emerald-100 text-xs sm:text-sm mt-1 max-w-md mx-auto">
                  This document has been cryptographically validated. The certificate payload and signature are untampered and authentic.
                </p>
              </div>

              {/* Certificate Details Body */}
              <CardContent className="p-6 sm:p-8 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Certificate Type */}
                  <div className="p-4 rounded-xl bg-muted/40 border border-border/60 space-y-1">
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-primary" /> Certificate Type
                    </span>
                    <p className="text-base font-bold text-foreground">
                      {verificationResult.certificate.type}
                    </p>
                  </div>

                  {/* Certificate Number */}
                  <div className="p-4 rounded-xl bg-muted/40 border border-border/60 space-y-1">
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <QrCode className="w-3.5 h-3.5 text-primary" /> Certificate Number
                    </span>
                    <p className="text-base font-mono font-bold text-primary">
                      {verificationResult.certificate.certNo}
                    </p>
                  </div>

                  {/* Applicant Name */}
                  <div className="p-4 rounded-xl bg-muted/40 border border-border/60 space-y-1">
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-primary" /> Applicant Name
                    </span>
                    <p className="text-base font-bold text-foreground">
                      {verificationResult.certificate.name}
                    </p>
                  </div>

                  {/* Issue Date */}
                  <div className="p-4 rounded-xl bg-muted/40 border border-border/60 space-y-1">
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-primary" /> Date of Issue
                    </span>
                    <p className="text-base font-bold text-foreground">
                      {verificationResult.certificate.issueDate}
                    </p>
                  </div>
                </div>

                {/* Issuing Authority / Issuer Note */}
                {verificationResult.certificate.authority && (
                  <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 flex items-start gap-3">
                    <Building className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <span className="text-xs font-semibold text-foreground block">
                        Issuing Authority
                      </span>
                      <p className="text-xs text-muted-foreground">
                        {verificationResult.certificate.authority}
                      </p>
                    </div>
                  </div>
                )}

                {/* Cryptographic Security Details */}
                <div className="pt-4 border-t border-border/60 text-xs text-muted-foreground space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]">
                    <span className="text-muted-foreground/80">Verification Method:</span>
                    <span className="font-mono text-foreground font-medium">HMAC-SHA256 (Constant-Time Verification)</span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]">
                    <span className="text-muted-foreground/80">Tamper Status:</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Integrity Verified (0 Modifications)</span>
                  </div>
                </div>

                {/* Actions Bar */}
                <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                  <Button
                    variant="outline"
                    className="w-full sm:w-auto flex-1 gap-2 border-border/80 text-xs"
                    asChild
                  >
                    <Link href="/verify">
                      Scan Another Certificate
                    </Link>
                  </Button>
                  <Button
                    variant="default"
                    className="w-full sm:w-auto flex-1 gap-2 text-xs"
                    asChild
                  >
                    <Link href="/certificate-generator">
                      Generate New Certificate <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* SCENARIO 2: INVALID OR TAMPERED CERTIFICATE */}
          {hasParams && (!verificationResult || !verificationResult.isValid) && (
            <Card className="border-2 border-destructive/40 bg-card shadow-xl overflow-hidden rounded-2xl">
              {/* Red Header Banner */}
              <div className="bg-destructive text-destructive-foreground p-6 sm:p-8 text-center relative overflow-hidden">
                <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md text-white flex items-center justify-center mx-auto mb-3 shadow-inner">
                  <AlertTriangle className="w-10 h-10 text-white" />
                </div>

                <Badge className="bg-black/30 text-white border-0 text-xs px-3 py-1 mb-2">
                  Cryptographic Verification Failed
                </Badge>

                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                  Invalid or Tampered Certificate
                </h2>
                <p className="text-white/90 text-xs sm:text-sm mt-1 max-w-md mx-auto">
                  {verificationResult?.error || 'The cryptographic signature is invalid, missing, or does not match the certificate data.'}
                </p>
              </div>

              <CardContent className="p-6 sm:p-8 space-y-5 text-center">
                <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs leading-relaxed max-w-md mx-auto text-left space-y-1.5">
                  <strong className="block text-foreground">Security Warning:</strong>
                  <p>
                    This document could not be authenticated. Either the certificate information was altered after signing, or the verification link was tampered with.
                  </p>
                  <p>
                    <strong>Do not accept or rely on this document.</strong> Contact the issuing authority to obtain a fresh, valid certificate.
                  </p>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <Button asChild variant="outline" className="w-full sm:w-auto">
                    <Link href="/verify">
                      Scan Another QR Code
                    </Link>
                  </Button>
                  <Button asChild className="w-full sm:w-auto">
                    <Link href="/">
                      Return to Home Studio
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* SCENARIO 3: STANDALONE QR SCANNER (When visiting /verify directly) */}
          <div className="pt-2">
            <CertificateScanner />
          </div>

          {/* Trust Guarantee Box */}
          <div className="text-center text-xs text-muted-foreground max-w-md mx-auto space-y-1 pt-4">
            <p className="flex items-center justify-center gap-1.5 font-medium text-foreground">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              100% Stateless & Cryptographically Secure
            </p>
            <p className="leading-relaxed">
              Certificate records are signed with high-entropy HMAC-SHA256 secrets. Verification runs in constant time without any centralized database storage or tracking.
            </p>
          </div>
        </div>
      </main>
    </>
  );
}
