const path = require("path");
const redirects = require("./data/redirects.json");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  outputFileTracingRoot: path.join(__dirname),
  outputFileTracingIncludes: {
    "/api/admin/shipping-label-pdf": [
      "./node_modules/pdfkit/js/standard-fonts/**/*",
      "./node_modules/pdfkit/js/data/**/*",
    ],
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  images: {
    unoptimized: true,
  },
  async redirects() {
    return redirects;
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/llms.txt",
          destination: "/api/llms?mode=short",
        },
        {
          source: "/llms-full.txt",
          destination: "/api/llms?mode=full",
        },
      ],
      afterFiles: [
        {
          source: "/google-shopping.xml",
          destination: "/api/feed/google-shopping",
        },
        {
          source: "/api/v1/:path*",
          destination: "/api/:path*",
        },
      ],
    };
  },
  async headers() {
    const agentLinkHeader = [
      '</.well-known/api-catalog>; rel="api-catalog"',
      '</.well-known/ai-catalog.json>; rel="service-desc"',
      '</.well-known/mcp/server-card.json>; rel="service-desc"',
      '</.well-known/agent-card.json>; rel="service-desc"',
      '</.well-known/agent-skills/index.json>; rel="service-meta"',
      '</.well-known/oauth-protected-resource>; rel="service-meta"',
      '</llms.txt>; rel="service-doc"',
      '</auth.md>; rel="service-doc"',
      '</openapi.json>; rel="service-desc"',
      '</developers>; rel="service-doc"',
    ].join(", ");

    const publicApiCorsHeaders = [
      { key: "Access-Control-Allow-Origin", value: "*" },
      { key: "Access-Control-Allow-Methods", value: "GET, POST, OPTIONS" },
      { key: "RateLimit-Limit", value: "120" },
      { key: "RateLimit-Remaining", value: "119" },
      { key: "RateLimit-Reset", value: "60" },
      { key: "RateLimit-Policy", value: "120;w=60" },
    ];

    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Link",
            value: agentLinkHeader,
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        source: "/.well-known/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET, OPTIONS" },
          { key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" },
          { key: "X-Robots-Tag", value: "noindex, follow" },
        ],
      },
      {
        source: "/llms.txt",
        headers: [
          { key: "Content-Type", value: "text/markdown; charset=utf-8" },
          { key: "Vary", value: "Accept" },
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "X-Robots-Tag", value: "noindex, follow" },
        ],
      },
      {
        source: "/llms-full.txt",
        headers: [
          { key: "Content-Type", value: "text/markdown; charset=utf-8" },
          { key: "Vary", value: "Accept" },
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "X-Robots-Tag", value: "noindex, follow" },
        ],
      },
      {
        source: "/auth.md",
        headers: [
          { key: "Content-Type", value: "text/markdown; charset=utf-8" },
          { key: "Vary", value: "Accept" },
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "X-Robots-Tag", value: "noindex, follow" },
        ],
      },
      {
        source: "/openapi.json",
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      },
      {
        source: "/api/orders",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/api/products",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          ...publicApiCorsHeaders,
        ],
      },
      {
        source: "/api/mcp",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          ...publicApiCorsHeaders,
        ],
      },
      {
        source: "/api/health",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          ...publicApiCorsHeaders,
        ],
      },
      {
        source: "/api/feed/:path*",
        headers: publicApiCorsHeaders,
      },
      {
        source: "/api/llms",
        headers: publicApiCorsHeaders,
      },
    ];
  },
};

module.exports = nextConfig;
