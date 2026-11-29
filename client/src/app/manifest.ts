import type { MetadataRoute } from "next";
import { description, siteName } from "@/shared/config/site";

export default function manifest(): MetadataRoute.Manifest {
  return { id: "/", name: siteName, short_name: "Варна Бус", description, lang: "bg",
    start_url: "/", display: "standalone", background_color: "#292c2c", theme_color: "#191c1b",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
    ]
  };
}
