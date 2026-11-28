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
import { tools, iconMap } from '@/lib/tools';
import { ChevronDown, Search, Menu, X, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/brand-logo';
import { Input } from './ui/input';
import { ThemeToggle } from './theme-toggle';
import { Badge } from './ui/badge';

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
    <header className="sticky top-0 z-50 w-full border-b border-border/80 bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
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
              href="/resize-image"
              className="px-3 py-1.5 rounded-lg text-foreground/70 hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              Resize Image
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

        {/* Right Search, Theme Toggle & Free Badge */}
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

          <Badge variant="secondary" className="hidden md:inline-flex text-[11px] font-medium py-1 px-2.5 bg-green-500/10 text-green-700 dark:text-green-400 border border-green-500/20">
            Free • No Signup
          </Badge>

          {/* Dark / Light Theme Toggle */}
          <ThemeToggle />

          {/* Mobile Hamburger Menu Toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden h-9 w-9"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-border bg-background/95 backdrop-blur-md p-4 space-y-4 max-h-[calc(100vh-4rem)] overflow-y-auto">
          {/* Mobile Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search all tools..."
              value={searchValue}
              onChange={e => handleSearchInput(e.target.value)}
              className="pl-9 h-10 text-sm bg-muted/60"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <Link
              href="/merge-pdf"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-lg border bg-card text-xs font-medium flex items-center gap-2"
            >
              Merge PDF
            </Link>
            <Link
              href="/split-pdf"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-lg border bg-card text-xs font-medium flex items-center gap-2"
            >
              Split PDF
            </Link>
            <Link
              href="/compress-pdf"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-lg border bg-card text-xs font-medium flex items-center gap-2"
            >
              Compress PDF
            </Link>
            <Link
              href="/resize-image"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-lg border bg-card text-xs font-medium flex items-center gap-2"
            >
              Resize Image
            </Link>
            <Link
              href="/edit-pdf"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-lg border bg-card text-xs font-medium flex items-center gap-2"
            >
              Edit PDF
            </Link>
            <Link
              href="/image-to-pdf"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-lg border bg-card text-xs font-medium flex items-center gap-2"
            >
              Image to PDF
            </Link>
          </div>

          <div className="space-y-1 pt-2 border-t">
            <p className="text-xs uppercase font-bold text-muted-foreground tracking-wider mb-2">
              Popular Tools
            </p>
            {tools.slice(0, 10).map(tool => (
              <Link
                key={tool.slug}
                href={`/${tool.slug}`}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between py-2 px-1 text-sm border-b border-border/40 hover:text-primary"
              >
                <span>{tool.name}</span>
                <span className="text-xs text-muted-foreground">{tool.category}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
