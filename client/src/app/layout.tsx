import type { Metadata, Viewport } from "next";
import { description, siteName, siteUrl, title } from "@/shared/config/site";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { ConfigProvider } from "@/shared/lib/providers/config";

const preview = {
  url: "/brand/share.jpg",
  width: 1200,
  height: 630,
  alt: "Grand Varna Bus — карта на автобусите във Варна",
};

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title,
  description,
  applicationName: siteName,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "bg_BG",
    siteName,
    url: "/",
    title,
    description,
    images: [preview],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [preview],
  },
  icons: { apple: "/brand/apple-touch-icon.png" },
  appleWebApp: {
    capable: true,
    title: siteName,
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#292929",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="bg"
      className="h-full antialiased text-pretty"
      suppressHydrationWarning
    >
      <ConfigProvider>
        <body className="min-h-full">{children}</body>
      </ConfigProvider>
    </html>
  );
}
