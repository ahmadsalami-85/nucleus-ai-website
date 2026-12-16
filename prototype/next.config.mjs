/** @type {import('next').NextConfig} */
const config = {
  output: "standalone",
  devIndicators: false,
  poweredByHeader: false,
  serverExternalPackages: ["pdfjs-dist"],
  outputFileTracingExcludes: {
    "/*": [
      "./qa/**/*",
      "./data/**/*",
      "**/*.sqlite*",
      "**/*.db*",
    ],
  },
  outputFileTracingIncludes: {
    "/api/lokal": [
      "node_modules/pdfjs-dist/legacy/build/pdf*.mjs",
      "node_modules/@napi-rs/canvas*/**/*",
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline'" +
              (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "") +
              "; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
          },
        ],
      },
    ];
  },
};
export default config;
