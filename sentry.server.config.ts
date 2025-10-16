import * as Sentry from '@sentry/nextjs';

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;
const ENVIRONMENT = process.env.NEXT_PUBLIC_ENVIRONMENT || process.env.NODE_ENV || 'development';

Sentry.init({
  dsn: SENTRY_DSN,
  environment: ENVIRONMENT,

  // Adjust this value in production, or use tracesSampler for greater control
  tracesSampleRate: ENVIRONMENT === 'production' ? 0.1 : 1.0,

  // Note: We don't enable Session Replay on the server

  beforeSend(event) {
    // Don't send errors in development unless explicitly enabled
    if (ENVIRONMENT === 'development' && !process.env.SENTRY_DEBUG) {
      return null;
    }

    return event;
  },

  // Add release info if available
  release: process.env.VERCEL_GIT_COMMIT_SHA,
});

