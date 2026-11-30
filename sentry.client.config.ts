import * as Sentry from "@sentry/nextjs";

// Automated browsers (crawlers, uptime/SEO scanners, Googlebot's renderer)
// produce errors no patient will ever hit, e.g. React `removeChild`
// NotFoundError from HeadlessChrome.
const BOT_USER_AGENT = /HeadlessChrome|Googlebot|bot\b|crawler|spider|Lighthouse/i;

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Only enable in production
  enabled: process.env.NODE_ENV === "production",

  // Performance monitoring sample rate (10% of transactions)
  tracesSampleRate: 0.1,

  // Disable debug in production
  debug: false,

  // Service worker registration is a progressive enhancement. It fails on
  // flaky networks, in in-app browsers and behind content blockers; the site
  // works without it, so these are not actionable.
  ignoreErrors: [/Failed to register a ServiceWorker/],

  // Filter out noisy errors from third-party widgets and bots
  beforeSend(event) {
    if (
      typeof navigator !== "undefined" &&
      BOT_USER_AGENT.test(navigator.userAgent)
    ) {
      return null;
    }

    const frames =
      event.exception?.values?.flatMap((e) => e.stacktrace?.frames ?? []) ?? [];

    if (
      frames.some(
        (f) =>
          // Ignore errors from ZnanyLekarz widget scripts
          f.filename?.includes("znanylekarz.pl") ||
          f.filename?.includes("docplanner.com") ||
          // Sentry normalizes the vendor script to app:///js/widget.js
          /(^|\/)js\/widget\.js$/.test(f.filename ?? "") ||
          // Google's Web Rendering Service stubs serviceWorker.register and
          // rejects it ("Error: Rejected")
          f.function?.startsWith("wrsParams.")
      )
    ) {
      return null;
    }
    return event;
  },
});
