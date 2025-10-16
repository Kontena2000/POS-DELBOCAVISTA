# Sentry Integration Guide

This application uses **Sentry** for error monitoring and performance tracking in production.

## What is Sentry?

Sentry is an error tracking and monitoring platform that helps you:
- Track errors and exceptions in real-time
- Monitor performance issues
- Replay user sessions when errors occur
- Get notified of critical issues
- Track release deployments

## Setup Instructions

### 1. Create a Sentry Account

1. Go to [sentry.io](https://sentry.io) and sign up (free tier available)
2. Create a new organization (or use existing)
3. Create a new project:
   - Platform: **Next.js**
   - Project name: `restaurant-pos` (or your choice)

### 2. Get Your DSN

After creating the project:
1. Go to **Settings** → **Projects** → Your Project
2. Click on **Client Keys (DSN)**
3. Copy the **DSN** value

### 3. Get Auth Token

For source map uploads:
1. Go to **Settings** → **Account** → **API** → **Auth Tokens**
2. Click **Create New Token**
3. Select scopes:
   - `project:read`
   - `project:releases`
   - `org:read`
4. Copy the token

### 4. Configure Environment Variables

Create a `.env.local` file (or update existing):

```bash
# Required for error tracking
NEXT_PUBLIC_SENTRY_DSN=https://your-key@o123456.ingest.sentry.io/123456

# Required for source map uploads
SENTRY_ORG=your-organization-slug
SENTRY_PROJECT=your-project-slug
SENTRY_AUTH_TOKEN=your-auth-token

# Optional
NEXT_PUBLIC_ENVIRONMENT=production
NEXT_PUBLIC_APP_VERSION=2.3.1
```

### 5. Deploy

Deploy your application. Sentry will automatically:
- Track JavaScript errors
- Monitor API errors
- Record performance metrics
- Upload source maps (for readable stack traces)

## Features

### Error Tracking

All uncaught errors are automatically sent to Sentry with:
- Full stack trace
- User context (if logged in)
- Venue and client context
- Browser and device information
- User actions leading up to error

### Error Boundaries

The app has specialized error boundaries for different sections:

```typescript
import { POSErrorBoundary } from '@/components/ErrorBoundaries/POSErrorBoundary';

<POSErrorBoundary>
  <YourPOSComponent />
</POSErrorBoundary>
```

Available boundaries:
- `POSErrorBoundary` - For POS system
- `KDSErrorBoundary` - For kitchen display
- `AdminErrorBoundary` - For admin panel
- `BaseErrorBoundary` - Generic boundary

### Manual Error Tracking

Track custom errors:

```typescript
import { captureException, captureMessage } from '@/lib/sentry';

try {
  await riskyOperation();
} catch (error) {
  captureException(error, {
    operation: 'riskyOperation',
    user_id: currentUser.id,
  });
}

// Or log a message
captureMessage('Order processing completed', 'info', {
  order_id: order.id,
  total: order.total,
});
```

### User Context

Set user context for better error tracking:

```typescript
import { setSentryUser } from '@/lib/sentry';

// After login
setSentryUser(user);

// On logout
setSentryUser(null);
```

### Breadcrumbs

Track user actions:

```typescript
import { addSentryBreadcrumb } from '@/lib/sentry';

addSentryBreadcrumb(
  'User added item to order',
  'user-action',
  'info',
  {
    item_id: item.id,
    quantity: 2,
  }
);
```

### Performance Tracking

Track performance:

```typescript
import { trackPerformance } from '@/lib/sentry';

const startTime = Date.now();
await processOrder(order);
const duration = Date.now() - startTime;

trackPerformance('process_order', duration, {
  order_id: order.id,
  items_count: order.items.length,
});
```

### Business Events

Track important events (not errors):

```typescript
import { trackEvent } from '@/lib/sentry';

trackEvent('order_completed', {
  order_id: order.id,
  total: order.total,
  payment_method: payment.method,
});
```

## Configuration

### Sample Rates

Configure in `sentry.client.config.ts`:

```typescript
// Traces (performance monitoring)
tracesSampleRate: 0.1, // 10% of transactions

// Session Replay
replaysSessionSampleRate: 0.1, // 10% of sessions
replaysOnErrorSampleRate: 1.0, // 100% when error occurs
```

### Filtering Errors

Errors are automatically filtered:

```typescript
ignoreErrors: [
  'NetworkError',
  'Failed to fetch',
  'Non-Error promise rejection',
  // Browser extension errors
  'chrome-extension://',
  'moz-extension://',
],
```

Add more patterns in `sentry.client.config.ts`.

### Environment-Specific Behavior

**Development:**
- Errors logged to console
- Not sent to Sentry (unless `NEXT_PUBLIC_SENTRY_DEBUG=true`)
- Full error details shown in error boundaries

**Production:**
- All errors sent to Sentry
- User-friendly error messages
- No stack traces shown to users

## Using Sentry Dashboard

### View Errors

1. Go to **Issues** in Sentry dashboard
2. Click on an issue to see:
   - Full stack trace
   - User context
   - Breadcrumbs (user actions)
   - Device/browser info
   - Number of affected users

### Session Replay

For errors with session replay:
1. Click on an error
2. Click **Replay** tab
3. Watch what the user did before the error

### Performance

1. Go to **Performance** in Sentry dashboard
2. See slow transactions
3. Identify performance bottlenecks

### Releases

Track which version has issues:
1. Go to **Releases**
2. See error rates per release
3. Compare versions

## Alerts

Set up alerts:

1. Go to **Alerts**
2. Click **Create Alert**
3. Choose conditions:
   - Error rate threshold
   - New issue types
   - Performance degradation
4. Choose notification channel:
   - Email
   - Slack
   - PagerDuty
   - Webhooks

### Recommended Alerts

For a POS system, set up:
- **Critical Errors**: Errors affecting >100 users/hour
- **Payment Failures**: Any error in payment processing
- **New Issues**: Alert on first occurrence of new errors
- **Performance**: API response time >2 seconds

## Best Practices

### 1. Don't Track Sensitive Data

Sentry automatically scrubs sensitive data, but be cautious:

```typescript
// ❌ Don't
captureException(error, {
  credit_card: '1234-5678-9012-3456',
  password: 'secret123',
});

// ✅ Do
captureException(error, {
  payment_method: 'card',
  order_id: orderId,
});
```

### 2. Add Context

Always add relevant context:

```typescript
captureException(error, {
  operation: 'create_order',
  venue_id: venue.id,
  user_role: user.role,
});
```

### 3. Use Appropriate Log Levels

```typescript
captureMessage('Order created', 'info'); // ✅ Good
captureMessage('Minor UI glitch', 'warning'); // ✅ Good
captureMessage('Payment failed', 'error'); // ✅ Good
```

### 4. Group Related Errors

Use fingerprinting for better grouping:

```typescript
Sentry.captureException(error, {
  fingerprint: ['payment-gateway', error.code],
});
```

### 5. Release Tracking

Tag releases to track when issues were introduced:

```typescript
// In sentry.server.config.ts
release: process.env.VERCEL_GIT_COMMIT_SHA,
```

## Troubleshooting

### Errors Not Appearing

1. Check DSN is correct
2. Verify environment is not `development` (unless debug enabled)
3. Check browser console for Sentry initialization errors
4. Verify network requests to Sentry (check Network tab)

### Too Many Errors

1. Adjust sample rates in config
2. Add more error filters
3. Fix underlying issues causing errors

### Source Maps Not Working

1. Verify `SENTRY_AUTH_TOKEN` is set
2. Check `SENTRY_ORG` and `SENTRY_PROJECT` are correct
3. Ensure builds are uploading source maps (check build logs)

### Performance Impact

Sentry has minimal performance impact:
- < 1% CPU overhead
- < 100KB bundle size
- Async error reporting
- Configurable sampling

## Cost

Sentry pricing tiers:
- **Free**: 5K errors/month, 10K performance units
- **Team**: $26/month - 50K errors/month
- **Business**: $80/month - 100K errors/month

For most restaurants:
- Start with **Free** tier
- Upgrade if you exceed limits
- Use sampling to stay within quotas

## Security

Sentry handles data securely:
- Data encrypted in transit (TLS)
- Data encrypted at rest
- GDPR compliant
- SOC 2 Type II certified
- HIPAA available (Business tier)

To delete user data:
```typescript
// On GDPR request
import { clearSentryContext } from '@/lib/sentry';

clearSentryContext();
```

## Testing

Test Sentry integration:

```typescript
// In browser console or test component
import { captureException } from '@/lib/sentry';

// Test error
throw new Error('Test Sentry Error');

// Or manually
captureException(new Error('Manual test error'));
```

## Disabling Sentry

To disable Sentry:

1. Remove or comment out `NEXT_PUBLIC_SENTRY_DSN` in `.env.local`
2. Or set `NEXT_PUBLIC_SENTRY_DSN=` (empty)

The app will continue to work without Sentry.

## Resources

- [Sentry Next.js Docs](https://docs.sentry.io/platforms/javascript/guides/nextjs/)
- [Sentry Dashboard](https://sentry.io)
- [Error Tracking Best Practices](https://docs.sentry.io/product/best-practices/)
- [Performance Monitoring](https://docs.sentry.io/product/performance/)

## Support

For issues with Sentry integration:
1. Check [Sentry documentation](https://docs.sentry.io)
2. Review configuration files in this project
3. Contact your development team

