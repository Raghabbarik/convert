'use client';

import React, { useState } from 'react';
import { Header } from '@/components/header';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Mail, MessageSquare, Send, CheckCircle2, HelpCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function ContactPage() {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !message.trim()) {
      toast({
        title: 'Missing information',
        description: 'Please provide at least your email and a message.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitted(true);
    toast({
      title: 'Message Received',
      description: 'Thank you for reaching out! We will review your message shortly.',
    });
  };

  return (
    <>
      <Header />
      <div className="container mx-auto py-12 px-4 md:px-6 max-w-4xl space-y-10">
        <div className="text-center space-y-3 max-w-xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
            <Mail className="w-3.5 h-3.5" />
            <span>Support & Feedback</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight font-headline">
            Contact SmoothConvert
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Have a question, feature request, or technical feedback? We&apos;d love to hear from you.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Contact Details Column */}
          <div className="md:col-span-5 space-y-6">
            <Card className="border-border/80">
              <CardContent className="p-6 space-y-4">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-primary" />
                  Direct Channels
                </h2>
                <div className="space-y-3 text-xs text-muted-foreground">
                  <div>
                    <p className="font-semibold text-foreground">Support & Inquiries:</p>
                    <p className="text-primary font-mono mt-0.5">support@smoothconvert.com</p>
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">Response Time:</p>
                    <p className="mt-0.5">Usually within 24 to 48 hours on business days.</p>
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">Platform Status:</p>
                    <p className="mt-0.5 text-green-600 dark:text-green-400 font-medium flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                      All tools operational 100%
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/80 bg-muted/20">
              <CardContent className="p-6 space-y-2.5">
                <h3 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-primary" />
                  Quick Help
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Notice an issue with a conversion? Since SmoothConvert processes documents on your device, refreshing the tab or clearing browser cache resolves most temporary memory issues.
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Form Column */}
          <div className="md:col-span-7">
            <Card className="border-border/80 shadow-md">
              <CardContent className="p-6 sm:p-8">
                {isSubmitted ? (
                  <div className="py-12 text-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-green-500/10 text-green-600 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <h2 className="text-xl font-bold">Message Sent!</h2>
                    <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                      Thank you for contacting SmoothConvert. We have received your submission and will get back to you as soon as possible.
                    </p>
                    <Button variant="outline" size="sm" onClick={() => setIsSubmitted(false)}>
                      Send Another Message
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="contact-name" className="text-xs">Your Name</Label>
                        <Input
                          id="contact-name"
                          placeholder="e.g. Alex Smith"
                          value={name}
                          onChange={e => setName(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="contact-email" className="text-xs">Your Email *</Label>
                        <Input
                          id="contact-email"
                          type="email"
                          required
                          placeholder="alex@example.com"
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="contact-subject" className="text-xs">Subject</Label>
                      <Input
                        id="contact-subject"
                        placeholder="Feature Request, Bug Report, General Question..."
                        value={subject}
                        onChange={e => setSubject(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="contact-message" className="text-xs">Your Message *</Label>
                      <Textarea
                        id="contact-message"
                        required
                        rows={5}
                        placeholder="How can we help you?"
                        value={message}
                        onChange={e => setMessage(e.target.value)}
                        className="resize-none"
                      />
                    </div>

                    <Button type="submit" size="lg" className="w-full font-semibold gap-2">
                      <Send className="w-4 h-4" />
                      Send Message
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
