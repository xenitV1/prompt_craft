import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PromptCraft - Advanced AI Prompt Generation Platform",
  description: "Create structured AI prompts with custom templates, detail levels, and multi-format output. Transform your requests into perfectly structured prompts for better AI interactions.",
  keywords: ["PromptCraft", "AI prompt", "prompt engineering", "AI assistant", "JSON structure", "YAML", "Markdown", "template builder"],
  authors: [{ name: "PromptCraft Team" }],
  openGraph: {
    title: "PromptCraft - Advanced AI Prompt Generation Platform",
    description: "Create structured AI prompts with custom templates and detail levels",
    url: "https://github.com/xenitV1/promptcraft",
    siteName: "PromptCraft",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PromptCraft - Advanced AI Prompt Generation Platform",
    description: "Create structured AI prompts with custom templates and detail levels",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
