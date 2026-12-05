import type { Metadata, Viewport } from "next";
import "./globals.css";
import { siteStatus } from "@/config/siteStatus";
import { LanguageProvider } from "@/context/LanguageContext";

export const viewport: Viewport = {
  themeColor: "#7c1119",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://shivshaktisevafoundation.in";

const defaultMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "शिवशक्ति सेवा फाउंडेशन | मानव सेवा • राहत कार्य • पुनर्वास",
  description:
    "शिवशक्ति सेवा फाउंडेशन गरीब, जरूरतमंद, असहाय और प्राकृतिक आपदा से प्रभावित लोगों की सेवा, राहत, भोजन वितरण, शिक्षा एवं स्वास्थ्य सहायता के लिए समर्पित संस्था है।",
  keywords: [
    "शिवशक्ति सेवा फाउंडेशन",
    "सामाजिक सेवा",
    "मानव सेवा",
    "बाढ़ राहत",
    "भोजन वितरण",
    "गरीबों की सहायता",
    "जरूरतमंदों की सहायता",
    "आपदा राहत",
    "पुनर्वास",
    "स्वयंसेवक",
    "दान",
    "सहयोग",
  ],
  authors: [{ name: "शिवशक्ति सेवा फाउंडेशन" }],
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    title: "शिवशक्ति सेवा फाउंडेशन | सेवा केवल सहायता नहीं, मानवता के प्रति हमारा दायित्व है",
    description:
      "गरीब, असहाय और आपदा प्रभावित परिवारों के साथ मिलकर राहत, पुनर्वास और सम्मानपूर्ण जीवन निर्माण के लिए समर्पित संस्था।",
    url: siteUrl,
    siteName: "शिवशक्ति सेवा फाउंडेशन",
    images: [
      {
        url: "/images/logo/official_logo.png",
        width: 1200,
        height: 630,
        alt: "शिवशक्ति सेवा फाउंडेशन का आधिकारिक प्रतीक चिन्ह",
      },
    ],
    locale: "hi_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "शिवशक्ति सेवा फाउंडेशन",
    description:
      "मानव सेवा और राहत कार्यों के लिए समर्पित सामाजिक कल्याण संस्था।",
    images: ["/images/logo/official_logo.png"],
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/icon-192.png",
  },
  manifest: "/manifest.json",
};

export function generateMetadata(): Metadata {
  if (siteStatus.suspended) {
    return {
      title: siteStatus.title,
      description: siteStatus.message,
      robots: { index: false, follow: false },
    };
  }
  return defaultMetadata;
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (siteStatus.suspended) {
    return (
      <html lang="en" dir="ltr">
        <body className="min-h-screen bg-brand-cream-50 text-brand-charcoal-900 antialiased">
          {children}
        </body>
      </html>
    );
  }

  return (
    <html lang="hi" dir="ltr" className="scroll-smooth">
      <head>
        {/* Structured Data for NGO */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "NGO",
              name: "शिवशक्ति सेवा फाउंडेशन",
              alternateName: "Shivshakti Seva Foundation",
              url: siteUrl,
              logo: `${siteUrl}/images/logo/official_logo.png`,
              description:
                "गरीब और जरूरतमंद लोगों की सहायता, बाढ़ एवं प्राकृतिक आपदा राहत, भोजन वितरण और पुनर्वास कार्यों के लिए समर्पित संस्था।",
              areaServed: "भारत",
              knowsLanguage: "hi",
              slogan: "सेवा केवल सहायता नहीं, मानवता के प्रति हमारा दायित्व है।",
            }),
          }}
        />
      </head>
      <body className="min-h-screen bg-brand-cream-100 text-brand-charcoal-900 antialiased selection:bg-brand-saffron-500 selection:text-white">
        {/* Single Global Mount Point for Google Website Translator */}
        <div id="google_translate_element" aria-hidden="true" />
        <LanguageProvider>
          {children}
        </LanguageProvider>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              function googleTranslateElementInit() {
                try {
                  if (window.google && window.google.translate) {
                    new google.translate.TranslateElement({
                      pageLanguage: 'hi',
                      includedLanguages: 'en,hi',
                      layout: google.translate.TranslateElement.InlineLayout.SIMPLE,
                      autoDisplay: false
                    }, 'google_translate_element');
                  }
                } catch (e) {
                  console.warn('Google Translate Init Warning:', e);
                }
              }
            `,
          }}
        />
        <script
          src="https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
          async
        />
      </body>
    </html>
  );
}
