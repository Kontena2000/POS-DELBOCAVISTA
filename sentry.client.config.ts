import * as Sentry from '@sentry/nextjs';

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;
const ENVIRONMENT = process.env.NEXT_PUBLIC_ENVIRONMENT || process.env.NODE_ENV || 'development';

Sentry.init({
  dsn: SENTRY_DSN,
  environment: ENVIRONMENT,
  
  // Adjust this value in production, or use tracesSampler for greater control
  tracesSampleRate: ENVIRONMENT === 'production' ? 0.1 : 1.0,

  // Session Replay
  replaysOnErrorSampleRate: 1.0,
  replaysSessionSampleRate: ENVIRONMENT === 'production' ? 0.1 : 0.0,

  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,
      blockAllMedia: true,
    }),
    Sentry.browserTracingIntegration(),
  ],

  // Ignore common errors
  ignoreErrors: [
    // Browser extensions
    'top.GLOBALS',
    'fb_xd_fragment',
    'Non-Error promise rejection captured',
    // Network errors
    'NetworkError',
    'Network request failed',
    'Failed to fetch',
    // React hydration mismatches (usually not critical)
    'Hydration failed',
    'There was an error while hydrating',
  ],

  beforeSend(event, hint) {
    // Don't send errors in development unless explicitly enabled
    if (ENVIRONMENT === 'development' && !process.env.NEXT_PUBLIC_SENTRY_DEBUG) {
      return null;
    }

    // Filter out errors from browser extensions
    if (event.exception) {
      const exceptionValues = event.exception.values || [];
      for (const exception of exceptionValues) {
        if (exception.stacktrace?.frames) {
          const hasExtensionFrame = exception.stacktrace.frames.some(
            (frame) =>
              frame.filename?.includes('chrome-extension://') ||
              frame.filename?.includes('moz-extension://')
          );
          if (hasExtensionFrame) {
            return null;
          }
        }
      }
    }

    return event;
  },

  // Add user context
  beforeBreadcrumb(breadcrumb) {
    // Don't log keypresses or clicks in production for privacy
    if (ENVIRONMENT === 'production') {
      if (breadcrumb.category === 'ui.click' || breadcrumb.category === 'ui.input') {
        return null;
      }
    }
    return breadcrumb;
  },
});

