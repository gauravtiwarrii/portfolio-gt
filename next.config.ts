import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const adsEnabled =
  /^ca-pub-\d+$/.test(process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim() ?? "") &&
  /^\d+$/.test(process.env.NEXT_PUBLIC_ADSENSE_SLOT_CONTENT?.trim() ?? "");

/**
 * Pages are static, so the policy can't carry a per-request nonce. Next inlines
 * its hydration data and this site inlines a theme script, which is why
 * script-src needs 'unsafe-inline'. Everything else is locked to this origin.
 * AdSense hosts join the list only when a publisher ID and an ad unit are configured.
 */
const ads = {
  script: adsEnabled
    ? [
        "https://pagead2.googlesyndication.com",
        "https://*.googlesyndication.com",
        "https://*.googletagservices.com",
        "https://*.google.com",
        "https://*.doubleclick.net",
        "https://*.adtrafficquality.google",
      ]
    : [],
  frame: adsEnabled
    ? [
        "https://*.googlesyndication.com",
        "https://*.doubleclick.net",
        "https://*.google.com",
        "https://*.adtrafficquality.google",
      ]
    : ["'none'"],
  connect: adsEnabled
    ? [
        "https://*.googlesyndication.com",
        "https://*.doubleclick.net",
        "https://*.google.com",
        "https://*.adtrafficquality.google",
      ]
    : [],
  img: adsEnabled ? ["https:"] : [],
};

const directives: Record<string, string[]> = {
  "default-src": ["'self'"],
  "script-src": [
    "'self'",
    "'unsafe-inline'",
    ...(isDev ? ["'unsafe-eval'", "https://va.vercel-scripts.com"] : []),
    ...ads.script,
  ],
  "style-src": ["'self'", "'unsafe-inline'"],
  "img-src": ["'self'", "data:", "blob:", ...ads.img],
  "font-src": ["'self'"],
  "connect-src": [
    "'self'",
    ...(isDev ? ["ws:", "https://va.vercel-scripts.com"] : []),
    ...ads.connect,
  ],
  "frame-src": ads.frame,
  "worker-src": ["'self'", "blob:"],
  "manifest-src": ["'self'"],
  "object-src": ["'none'"],
  "base-uri": ["'self'"],
  "form-action": ["'self'"],
  "frame-ancestors": ["'none'"],
  // Only on the real host: Safari applies this to http://localhost and breaks it.
  ...(process.env.VERCEL ? { "upgrade-insecure-requests": [] } : {}),
};

const contentSecurityPolicy = Object.entries(directives)
  .map(([name, values]) => [name, ...values].join(" "))
  .join("; ");

/**
 * The GATE study site had this domain first and lives on its own address now.
 * Old links and bookmarks still reach it, so these names can't be pages here.
 */
const GATE_SITE = "https://gate.hellogaurav.me";
const gatePages = [
  "changelog", "claude", "coverage", "dashboard", "faq", "product", "readiness", "resources",
  "guide", "ml-guide", "ml-guide.html", "learn", "topics", "syllabus", "revision", "planner",
  "practice", "practice-da", "gate-ml-practice", "gate-ml-practice.html", "questions", "pyq",
  "mock-test", "mock-da", "tutor",
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [60, 75, 85],
    deviceSizes: [360, 480, 640, 828, 1080, 1280, 1600, 1920],
  },
  // The admin API reads and writes posts at request time.
  outputFileTracingIncludes: {
    "/admin/**": ["./content/blogs/**"],
    "/api/admin/**": ["./content/blogs/**"],
  },
  async redirects() {
    return [
      // Search engines were given addresses like /about/index.html, which only that site had.
      { source: "/:path*/index.html", destination: `${GATE_SITE}/:path*`, permanent: true },
      ...gatePages.map((page) => ({
        source: `/${page}/:path*`,
        destination: `${GATE_SITE}/${page}/:path*`,
        permanent: true,
      })),
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
          },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
      ...["/projects/:file*.webp", "/lakehouse/:file*"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      })),
      // Without a name from here, Vercel sends the address as the file name, and browsers prefer
      // that to the name in the link. routes.spec.ts keeps these in step with src/data/profile.ts.
      ...[
        ["/resume-data-engineer.pdf", "Gaurav-Tiwari-Data-Engineer-Resume.pdf"],
        ["/resume.pdf", "Gaurav-Tiwari-Software-Engineer-Resume.pdf"],
      ].map(([source, name]) => ({
        source: source!,
        headers: [{ key: "Content-Disposition", value: `inline; filename="${name}"` }],
      })),
    ];
  },
};

export default nextConfig;
