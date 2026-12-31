import type { Metadata } from "next";
import Link from "next/link";
import { Bricolage_Grotesque } from "next/font/google";
import Navigation from "./navigation";
import { Logo, LogoMark } from "@/components/logo";
import { RouteLoader } from "@/components/route-loader";
import { PreferencesProvider } from "@/lib/preferences";
import { JsonLd } from "@/components/json-ld";
import { Analytics } from "@/components/analytics";
import { FeedbackBox } from "@/components/feedback-box";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });

const SITE = "https://www.clearpath.cv";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  // './' makes each page canonical at its own address.
  alternates: { canonical: "./" },
  openGraph: { siteName: "ClearPath", type: "website", locale: "en_IN", url: "./" },
  twitter: { card: "summary_large_image" },
  title: "ClearPath | Student loan repayment planning",
  description: "Put your education loans in one place, see your EMI, compare Avalanche and Snowball repayment, and test a refinance rate. Estimates only. Not a lender.",
};

const FOOTER: [string, [string, string][]][] = [
  ['Company', [['/about', 'About'], ['/testimonials', 'Reviews'], ['/partners', 'Partners'], ['/careers', 'Careers'], ['/contact', 'Contact Us']]],
  ['Product', [['/product', 'What it does'], ['/pricing', 'Pricing'], ['/#how-it-works', 'How it works']]],
  ['Resources', [['/learn', 'Learning centre'], ['/blog', 'Blog'], ['/calculator', 'Loan calculator'], ['/faqs', 'FAQs']]],
  ['Legal', [['/privacy', 'Privacy'], ['/terms', 'Terms'], ['/refunds', 'Refunds'], ['/editorial-standards', 'How we check content']]],
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`h-full antialiased ${bricolage.variable}`}>
      <body className="min-h-full flex flex-col bg-[#fafbf9] text-[#0b0f1a] antialiased selection:bg-[#d8f2a7] selection:text-[#0b0f1a]">
        <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", name: "ClearPath", url: SITE, logo: `${SITE}/apple-icon.png`, email: "feedback@clearpath.cv" }} />
        <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "ClearPath", url: SITE, inLanguage: "en-IN" }} />
        <a href="#main-content" className="skip-link">Skip to main content</a>
        <PreferencesProvider>
        <RouteLoader />
        <Navigation />
        <div id="main-content" tabIndex={-1} className="flex-1 flex flex-col outline-none">
          {children}
        </div>
        </PreferencesProvider>
        <Analytics />
        <footer className="cp-site-footer relative overflow-hidden border-t border-white/15 bg-[#0f3d32] text-[#c9d8d1]">
          <LogoMark className="pointer-events-none absolute -bottom-16 -right-8 h-72 w-72 text-[#d8f2a7] opacity-[0.07]" />
          <div className="relative mx-auto max-w-6xl px-4 pb-8 pt-14 sm:px-6 lg:pt-16">
            <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
              <div>
                <Logo className="text-white" />
                <p className="font-editorial mt-5 text-4xl leading-tight text-[#d8f2a7] sm:text-5xl">Clarity for what&rsquo;s next.</p>
              </div>
              <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-6 sm:grid-cols-4">
                {FOOTER.map(([heading, links]) => (
                  <div key={heading}>
                    <p className="text-sm font-semibold text-[#d8f2a7]">{heading}</p>
                    <ul className="mt-1">
                      {links.map(([href, label]) => (
                        <li key={href}>
                          <Link href={href} className="inline-flex min-h-9 items-center text-sm text-white underline-offset-4 hover:underline">{label}</Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </nav>
            </div>
            <FeedbackBox />
            <div className="mt-10 flex flex-col gap-3 border-t border-white/15 pt-6 text-sm sm:flex-row sm:justify-between sm:gap-8">
              <p className="max-w-2xl">ClearPath gives estimates from the figures you enter. It is not a lender, loan servicer or financial adviser.</p>
              <p className="shrink-0">&copy; 2026 ClearPath</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
