'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { tools, iconMap } from '@/lib/tools';
import { ChevronDown, Search, Menu, X, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/brand-logo';
import { Input } from './ui/input';
import { ThemeToggle } from './theme-toggle';

const organizeTools = tools.filter(t => t.category === 'Organize PDF');
const optimizeTools = tools.filter(t => t.category === 'Optimize PDF');
const convertToPdfTools = tools.filter(t => t.category === 'Convert to PDF');
const convertFromPdfTools = tools.filter(t => t.category === 'Convert from PDF');
const editPdfTools = tools.filter(t => t.category === 'Edit PDF');
const securityTools = tools.filter(t => t.category === 'PDF Security');

type HeaderProps = {
  onSearchChange?: (query: string) => void;
};

export function Header({ onSearchChange }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  const handleSearchInput = (val: string) => {
    setSearchValue(val);
    onSearchChange?.(val);
  };

  return (
    <>
      {/* Reserve exact top space for fixed header + safe-area inset */}
      <div
        aria-hidden="true"
        className="w-full shrink-0"
        style={{ height: 'calc(max(var(--safe-area-inset-top, 0px), env(safe-area-inset-top, 0px)) + 4rem + 1px)' }}
      />
      <header
        style={{
          paddingTop: 'max(var(--safe-area-inset-top, 0px), env(safe-area-inset-top, 0px))',
          backdropFilter: 'blur(20px) saturate(160%)',
          WebkitBackdropFilter: 'blur(20px) saturate(160%)',
        }}
        className="fixed top-0 left-0 right-0 z-50 w-full border-b border-border/60 bg-background/75 supports-[backdrop-filter]:bg-background/65 transition-colors duration-300"
      >
      <div className="container flex h-16 items-center justify-between gap-4">
        {/* Brand Logo */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <BrandLogo size={36} className="w-9 h-9 group-hover:scale-105 transition-transform shadow-md shadow-primary/25" />
            <span className="font-extrabold text-xl tracking-tight">
              <span>Smooth</span>
              <span className="text-primary bg-clip-text text-transparent bg-gradient-to-r from-primary to-indigo-500">
                Convert
              </span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-1 text-sm font-medium">
            <Link
              href="/merge-pdf"
              className="px-3 py-1.5 rounded-lg text-foreground/70 hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              Merge PDF
            </Link>
            <Link
              href="/split-pdf"
              className="px-3 py-1.5 rounded-lg text-foreground/70 hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              Split PDF
            </Link>
            <Link
              href="/compress-pdf"
              className="px-3 py-1.5 rounded-lg text-foreground/70 hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              Compress PDF
            </Link>
            <Link
              href="/edit-pdf"
              className="px-3 py-1.5 rounded-lg text-foreground/70 hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              Edit PDF
            </Link>
            <Link
              href="/verify"
              className="px-3 py-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 font-semibold hover:bg-emerald-500/10 transition-colors flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" />
              Verify Certificate
            </Link>

            {/* Convert PDF Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="flex items-center gap-1 px-3 py-1.5 text-foreground/70 hover:text-foreground hover:bg-muted/60"
                >
                  Convert
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-[520px] p-4" align="start">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <DropdownMenuLabel className="text-xs uppercase font-bold text-muted-foreground tracking-wider mb-2">
                      Convert to PDF
                    </DropdownMenuLabel>
                    <div className="space-y-1">
                      {convertToPdfTools.slice(0, 5).map(tool => {
                        const Icon = iconMap[tool.iconName];
                        return (
                          <DropdownMenuItem key={tool.slug} asChild className="cursor-pointer">
                            <Link href={`/${tool.slug}`} className="flex items-center gap-2.5 py-1.5">
                              <span
                                className="w-6 h-6 rounded-md flex items-center justify-center shrink-0 text-white"
                                style={{ backgroundColor: tool.color }}
                              >
                                <Icon className="w-3.5 h-3.5" />
                              </span>
                              <span className="text-sm font-medium">{tool.name}</span>
                            </Link>
                          </DropdownMenuItem>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <DropdownMenuLabel className="text-xs uppercase font-bold text-muted-foreground tracking-wider mb-2">
                      Convert from PDF
                    </DropdownMenuLabel>
                    <div className="space-y-1">
                      {convertFromPdfTools.slice(0, 5).map(tool => {
                        const Icon = iconMap[tool.iconName];
                        return (
                          <DropdownMenuItem key={tool.slug} asChild className="cursor-pointer">
                            <Link href={`/${tool.slug}`} className="flex items-center gap-2.5 py-1.5">
                              <span
                                className="w-6 h-6 rounded-md flex items-center justify-center shrink-0 text-white"
                                style={{ backgroundColor: tool.color }}
                              >
                                <Icon className="w-3.5 h-3.5" />
                              </span>
                              <span className="text-sm font-medium">{tool.name}</span>
                            </Link>
                          </DropdownMenuItem>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* All Tools Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="flex items-center gap-1 px-3 py-1.5 text-foreground/70 hover:text-foreground hover:bg-muted/60"
                >
                  All Tools
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-[640px] p-4 max-h-[480px] overflow-y-auto" align="start">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <DropdownMenuLabel className="text-xs uppercase font-bold text-muted-foreground tracking-wider mb-2">
                      Organize
                    </DropdownMenuLabel>
                    <div className="space-y-1">
                      {organizeTools.map(t => {
                        const Icon = iconMap[t.iconName];
                        return (
                          <DropdownMenuItem key={t.slug} asChild className="cursor-pointer">
                            <Link href={`/${t.slug}`} className="flex items-center gap-2 text-xs py-1">
                              <Icon className="w-3.5 h-3.5 text-primary" />
                              <span>{t.name}</span>
                            </Link>
                          </DropdownMenuItem>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <DropdownMenuLabel className="text-xs uppercase font-bold text-muted-foreground tracking-wider mb-2">
                      Edit & Protect
                    </DropdownMenuLabel>
                    <div className="space-y-1">
                      {[...editPdfTools, ...securityTools].map(t => {
                        const Icon = iconMap[t.iconName];
                        return (
                          <DropdownMenuItem key={t.slug} asChild className="cursor-pointer">
                            <Link href={`/${t.slug}`} className="flex items-center gap-2 text-xs py-1">
                              <Icon className="w-3.5 h-3.5 text-indigo-500" />
                              <span>{t.name}</span>
                            </Link>
                          </DropdownMenuItem>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <DropdownMenuLabel className="text-xs uppercase font-bold text-muted-foreground tracking-wider mb-2">
                      Optimize & Images
                    </DropdownMenuLabel>
                    <div className="space-y-1">
                      {optimizeTools.map(t => {
                        const Icon = iconMap[t.iconName];
                        return (
                          <DropdownMenuItem key={t.slug} asChild className="cursor-pointer">
                            <Link href={`/${t.slug}`} className="flex items-center gap-2 text-xs py-1">
                              <Icon className="w-3.5 h-3.5 text-emerald-500" />
                              <span>{t.name}</span>
                            </Link>
                          </DropdownMenuItem>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>
        </div>

        {/* Right Search & Theme Toggle */}
        <div className="flex items-center gap-3">
          {/* Live Search Input */}
          <div className="relative hidden sm:block w-48 md:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search tools..."
              value={searchValue}
              onChange={e => handleSearchInput(e.target.value)}
              className="pl-9 h-9 text-xs bg-muted/50 border-border/60 rounded-xl focus:bg-background transition-colors"
            />
          </div>

          {/* Dark / Light Theme Toggle */}
          <ThemeToggle />

          {/* Mobile Hamburger Menu using Radix Sheet (Portals to document.body, slides from right side) */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden h-9 w-9 text-foreground"
                aria-label="Toggle Menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              style={{ paddingTop: 0, paddingBottom: 0 }}
              className="w-[84%] max-w-[330px] p-0 flex flex-col gap-0 overflow-hidden rounded-l-[28px] sm:rounded-l-[32px] border-l border-border/80 shadow-2xl bg-background"
            >
              {/* Fixed Top Header below Android status bar so scrolled content never overlaps system icons */}
              <div
                style={{
                  paddingTop: 'max(36px, calc(var(--safe-area-inset-top, 0px) + 12px), calc(env(safe-area-inset-top, 0px) + 12px))',
                }}
                className="shrink-0 bg-background/95 backdrop-blur-md border-b border-border/80 px-4 pb-3"
              >
                <SheetHeader className="text-left pr-10">
                  <SheetTitle className="flex items-center gap-2 text-base font-extrabold tracking-tight">
                    <BrandLogo size={24} className="w-6 h-6 shadow-xs shadow-primary/20" />
                    <span>Tools &amp; Menu</span>
                  </SheetTitle>
                </SheetHeader>
              </div>

              {/* Inner Scrollable Menu Body */}
              <div
                style={{
                  paddingBottom: 'max(28px, calc(var(--safe-area-inset-bottom, 0px) + 20px), calc(env(safe-area-inset-bottom, 0px) + 20px))',
                }}
                className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
              >
                {/* Mobile Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search all tools..."
                    value={searchValue}
                    onChange={e => handleSearchInput(e.target.value)}
                    className="pl-9 h-10 text-xs bg-muted/60 rounded-xl"
                  />
                </div>

                {/* Quick Tools Grid */}
                <div>
                  <p className="text-[11px] font-bold uppercase text-muted-foreground tracking-wider mb-2">
                    Quick Tools
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/merge-pdf"
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-2.5 rounded-xl border bg-card text-xs font-semibold flex items-center gap-2 hover:border-primary/50 transition-colors"
                    >
                      Merge PDF
                    </Link>
                    <Link
                      href="/split-pdf"
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-2.5 rounded-xl border bg-card text-xs font-semibold flex items-center gap-2 hover:border-primary/50 transition-colors"
                    >
                      Split PDF
                    </Link>
                    <Link
                      href="/compress-pdf"
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-2.5 rounded-xl border bg-card text-xs font-semibold flex items-center gap-2 hover:border-primary/50 transition-colors"
                    >
                      Compress PDF
                    </Link>
                    <Link
                      href="/edit-pdf"
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-2.5 rounded-xl border bg-card text-xs font-semibold flex items-center gap-2 hover:border-primary/50 transition-colors"
                    >
                      Edit PDF
                    </Link>
                    <Link
                      href="/unlock-pdf"
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-2.5 rounded-xl border bg-card text-xs font-semibold flex items-center gap-2 hover:border-primary/50 transition-colors"
                    >
                      Unlock PDF
                    </Link>
                    <Link
                      href="/qr-converter"
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-2.5 rounded-xl border bg-card text-xs font-semibold flex items-center gap-2 hover:border-primary/50 transition-colors"
                    >
                      QR Converter
                    </Link>
                  </div>
                </div>

                {/* Popular Tools List */}
                <div className="space-y-1 pt-2 border-t border-border/80">
                  <p className="text-[11px] font-bold uppercase text-muted-foreground tracking-wider mb-2">
                    Popular Tools
                  </p>
                  {tools.slice(0, 14).map(tool => (
                    <Link
                      key={tool.slug}
                      href={`/${tool.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between py-2 px-2 text-xs rounded-lg hover:bg-muted/60 transition-colors"
                    >
                      <span className="font-medium text-foreground">{tool.name}</span>
                      <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                        {tool.category}
                      </span>
                    </Link>
                  ))}
                </div>

                {/* Verify Certificate Link */}
                <div className="pt-2 border-t border-border/80">
                  <Link
                    href="/verify"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold text-xs border border-emerald-500/20 hover:bg-emerald-500/20 transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Verify Certificate
                  </Link>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
    </>
  );
}
