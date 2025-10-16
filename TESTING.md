# Testing Guide

This project uses **Vitest** and **React Testing Library** for testing.

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode (recommended during development)
npm test -- --watch

# Run tests with UI
npm run test:ui

# Run tests with coverage
npm run test:coverage
```

## Test Structure

Tests are organized using the `__tests__` directory pattern:

```
src/
  lib/
    formatters.ts
    __tests__/
      formatters.test.ts
  components/
    shared/
      CurrencyDisplay.tsx
      __tests__/
        CurrencyDisplay.test.tsx
  stores/
    orderStore.ts
    __tests__/
      orderStore.test.ts
```

## Writing Tests

### Unit Tests (Utilities/Helpers)

```typescript
import { describe, it, expect } from 'vitest';
import { formatCurrency } from '../formatters';

describe('formatCurrency', () => {
  it('should format IDR currency correctly', () => {
    expect(formatCurrency(50000, 'IDR')).toContain('50');
  });
});
```

### Component Tests

```typescript
import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { CurrencyDisplay } from '../CurrencyDisplay';

describe('CurrencyDisplay', () => {
  it('should render formatted currency', async () => {
    render(<CurrencyDisplay amount={50000} />);
    
    await waitFor(() => {
      expect(screen.getByText(/50/)).toBeInTheDocument();
    });
  });
});
```

### Store Tests (Zustand)

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useOrderStore } from '../orderStore';

vi.mock('@/services/orderService', () => ({
  orderService: {
    getOrders: vi.fn(),
  },
}));

describe('orderStore', () => {
  beforeEach(() => {
    useOrderStore.setState({ orders: [] });
    vi.clearAllMocks();
  });

  it('should fetch orders', async () => {
    // Your test here
  });
});
```

## Test Utilities

### Render with Providers

```typescript
import { render } from '@/test-utils';

// Automatically wraps component with AppProvider and ThemeProvider
render(<YourComponent />);
```

### Mock Data Factories

```typescript
import { createMockUser, createMockOrder } from '@/test-utils/mocks';

const user = createMockUser({ name: 'John Doe' });
const order = createMockOrder({ total: 150000 });
```

## Mocking

### Mocking Services

```typescript
vi.mock('@/services/orderService', () => ({
  orderService: {
    getOrders: vi.fn(),
    createOrder: vi.fn(),
  },
}));

// In test
vi.mocked(orderService.getOrders).mockResolvedValue([mockOrder]);
```

### Mocking Supabase

The Supabase client is automatically mocked in `vitest.setup.ts`. For custom behavior:

```typescript
import { createMockSupabaseClient } from '@/test-utils/mocks';

const mockSupabase = createMockSupabaseClient();
```

### Mocking Next.js Router

```typescript
import { vi } from 'vitest';

vi.mock('next/router', () => ({
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    pathname: '/test',
  })),
}));
```

## Best Practices

1. **Test behavior, not implementation** - Focus on what the component/function does, not how it does it
2. **Use data-testid sparingly** - Prefer queries by role, label, or text
3. **Don't test third-party libraries** - Trust that React, Zustand, etc. work correctly
4. **Keep tests isolated** - Each test should be independent
5. **Use meaningful descriptions** - Test names should clearly describe what they test
6. **Mock external dependencies** - API calls, database, file system, etc.
7. **Test edge cases** - Empty states, errors, loading states
8. **Aim for meaningful coverage** - Don't just chase 100%, focus on critical paths

## Query Priorities (React Testing Library)

1. `getByRole` - Most accessible way
2. `getByLabelText` - For form fields
3. `getByPlaceholderText` - For form fields without labels
4. `getByText` - For non-interactive elements
5. `getByDisplayValue` - For form fields with current value
6. `getByAltText` - For images
7. `getByTitle` - For elements with title attribute
8. `getByTestId` - Last resort

## Common Patterns

### Testing Async State Changes

```typescript
await waitFor(() => {
  expect(screen.getByText('Success')).toBeInTheDocument();
});
```

### Testing User Interactions

```typescript
import { userEvent } from '@testing-library/user-event';

const user = userEvent.setup();
await user.click(screen.getByRole('button', { name: 'Submit' }));
```

### Testing Forms

```typescript
const input = screen.getByLabelText('Email');
await user.type(input, 'test@example.com');
expect(input).toHaveValue('test@example.com');
```

## Coverage Goals

- **Utilities/Helpers**: Aim for 90%+ coverage
- **Services**: Aim for 80%+ coverage
- **Components**: Focus on critical user paths
- **Stores**: Test all state mutations

## CI/CD Integration

Tests run automatically on:
- Pre-commit hooks (if configured)
- Pull requests
- Before deployments

## Troubleshooting

### Tests timeout
Increase timeout in `vitest.config.ts`:
```typescript
test: {
  testTimeout: 10000
}
```

### Memory issues
Run tests with more memory:
```bash
NODE_OPTIONS=--max_old_space_size=4096 npm test
```

### Act warnings
These are expected and safe to ignore in most cases. They indicate state updates that happen after component unmount during tests.

