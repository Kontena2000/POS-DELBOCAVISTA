/**
 * Sentry utility functions for error tracking and monitoring
 */

import * as Sentry from '@sentry/nextjs';
import type { User } from '@/types';

/**
 * Set user context for error tracking
 */
export const setSentryUser = (user: User | null) => {
  if (user) {
    Sentry.setUser({
      id: user.id,
      email: user.email || undefined,
      username: user.name,
      role: user.role,
      venue_ids: user.assigned_venues,
    });
  } else {
    Sentry.setUser(null);
  }
};

/**
 * Set additional context for errors
 */
export const setSentryContext = (context: string, data: Record<string, any>) => {
  Sentry.setContext(context, data);
};

/**
 * Add breadcrumb for debugging
 */
export const addSentryBreadcrumb = (
  message: string,
  category?: string,
  level?: Sentry.SeverityLevel,
  data?: Record<string, any>
) => {
  Sentry.addBreadcrumb({
    message,
    category: category || 'custom',
    level: level || 'info',
    data,
  });
};

/**
 * Capture an exception manually
 */
export const captureException = (error: Error, context?: Record<string, any>) => {
  Sentry.captureException(error, {
    contexts: context
      ? {
          custom: context,
        }
      : undefined,
  });
};

/**
 * Capture a message
 */
export const captureMessage = (
  message: string,
  level?: Sentry.SeverityLevel,
  context?: Record<string, any>
) => {
  Sentry.captureMessage(message, {
    level: level || 'info',
    contexts: context
      ? {
          custom: context,
        }
      : undefined,
  });
};

/**
 * Set tags for filtering errors
 */
export const setSentryTag = (key: string, value: string) => {
  Sentry.setTag(key, value);
};

/**
 * Set multiple tags at once
 */
export const setSentryTags = (tags: Record<string, string>) => {
  Sentry.setTags(tags);
};

/**
 * Wrapper for async functions with error tracking
 */
export const withSentryTracking = async <T>(
  fn: () => Promise<T>,
  operationName: string
): Promise<T> => {
  const transaction = Sentry.startTransaction({
    name: operationName,
    op: 'function',
  });

  try {
    const result = await fn();
    transaction.setStatus('ok');
    return result;
  } catch (error) {
    transaction.setStatus('internal_error');
    captureException(error as Error, { operation: operationName });
    throw error;
  } finally {
    transaction.finish();
  }
};

/**
 * Track performance
 */
export const trackPerformance = (name: string, duration: number, metadata?: Record<string, any>) => {
  addSentryBreadcrumb(`Performance: ${name}`, 'performance', 'info', {
    duration_ms: duration,
    ...metadata,
  });

  // Also send as a measurement
  Sentry.metrics.distribution('performance', duration, {
    tags: { operation: name },
  });
};

/**
 * Track business events (not errors)
 */
export const trackEvent = (eventName: string, data?: Record<string, any>) => {
  addSentryBreadcrumb(eventName, 'event', 'info', data);
};

/**
 * Initialize Sentry for the current session
 */
export const initializeSentry = (
  user: User | null,
  venue?: { id: string; name: string },
  client?: { id: string; name: string }
) => {
  // Set user
  if (user) {
    setSentryUser(user);
  }

  // Set venue context
  if (venue) {
    setSentryContext('venue', {
      venue_id: venue.id,
      venue_name: venue.name,
    });
    setSentryTag('venue_id', venue.id);
  }

  // Set client context
  if (client) {
    setSentryContext('client', {
      client_id: client.id,
      client_name: client.name,
    });
    setSentryTag('client_id', client.id);
  }

  // Set environment tags
  setSentryTag('app_version', process.env.NEXT_PUBLIC_APP_VERSION || 'unknown');
};

/**
 * Clear Sentry context on logout
 */
export const clearSentryContext = () => {
  Sentry.setUser(null);
  Sentry.setContext('venue', null);
  Sentry.setContext('client', null);
};

