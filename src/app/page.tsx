import type { Metadata } from "next";

import { PgLensLanding } from "@/components/pglens-landing";
import { getReleaseCatalog } from "@/lib/releases";
import { FAQS, getSiteUrl, SITE_CONFIG } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: SITE_CONFIG.title,
  },
  description: SITE_CONFIG.description,
  alternates: {
    canonical: "/",
    types: {
      "text/plain": `${getSiteUrl()}/llms.txt`,
    },
  },
  openGraph: {
    title: `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    description: SITE_CONFIG.ogDescription,
    url: "/",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    description: SITE_CONFIG.ogDescription,
  },
};

export default async function HomePage() {
  const siteUrl = getSiteUrl();
  const catalog = await getReleaseCatalog();
  const releases = catalog.platforms;
  const release = releases.windows;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: SITE_CONFIG.name,
        url: `${siteUrl}/`,
        sameAs: [SITE_CONFIG.githubUrl],
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}${SITE_CONFIG.logoPath}`,
        },
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: `${siteUrl}/`,
        name: SITE_CONFIG.name,
        description: SITE_CONFIG.description,
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
        inLanguage: "en-US",
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${siteUrl}/#software`,
        name: SITE_CONFIG.name,
        operatingSystem: SITE_CONFIG.operatingSystem,
        applicationCategory: SITE_CONFIG.category,
        description: SITE_CONFIG.description,
        url: `${siteUrl}/`,
        image: `${siteUrl}${SITE_CONFIG.logoPath}`,
        featureList: [...SITE_CONFIG.featureList],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
        ...(catalog.latestVersion ?? release.version
          ? { softwareVersion: catalog.latestVersion ?? release.version }
          : {}),
        ...(release.available && release.downloadUrl
          ? { downloadUrl: `${siteUrl}${release.downloadUrl}` }
          : {}),
        ...(release.fileSizeBytes
          ? { fileSize: `${release.fileSizeBytes} bytes` }
          : {}),
      },
      {
        "@type": "FAQPage",
        "@id": `${siteUrl}/#faq`,
        mainEntity: FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <PgLensLanding
        initialRelease={release}
        initialReleases={releases}
        initialHistory={catalog.history}
        initialLatestVersion={catalog.latestVersion}
      />
    </>
  );
}
