import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/katalog", "/layanan/", "/mahasiswa/", "/tentang", "/cara-kerja", "/faq"],
        disallow: ["/dashboard/", "/api/"],
      },
    ],
    sitemap: "https://kampuskarya.vercel.app/sitemap.xml",
  };
}
