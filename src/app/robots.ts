import { MetadataRoute } from "next";

export const revalidate = 86400;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/api/feed/google-shopping", "/google-shopping.xml"],
        disallow: [
          "/admin/",
          "/api/admin/",
          "/api/orders",
          "/api/customers",
          "/api/upload",
          "/api/send-email",
          "/checkout",
          "/mi-cuenta",
          "/cdn-cgi/",
        ],
      },
      {
        userAgent: [
          "Googlebot",
          "Googlebot-Image",
          "Google-Extended",
          "OAI-SearchBot",
          "GPTBot",
          "ChatGPT-User",
          "PerplexityBot",
          "Perplexity-User",
          "ClaudeBot",
          "Claude-SearchBot",
          "Claude-User",
          "bingbot",
          "DuckAssistBot",
          "Applebot-Extended",
          "Meta-ExternalAgent",
        ],
        allow: [
          "/",
          "/google-shopping.xml",
          "/api/feed/google-shopping",
          "/api/products",
          "/api/mcp",
          "/api/health",
          "/.well-known/",
        ],
        disallow: [
          "/admin/",
          "/api/admin/",
          "/api/orders",
          "/api/customers",
          "/api/upload",
          "/api/send-email",
          "/checkout",
          "/mi-cuenta",
          "/cdn-cgi/",
        ],
      },
    ],
    sitemap: "https://www.kamaluso.com/sitemap.xml",
  };
}
