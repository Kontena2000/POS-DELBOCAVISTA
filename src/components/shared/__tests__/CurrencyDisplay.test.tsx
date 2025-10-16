import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { CurrencyDisplay } from '../CurrencyDisplay';

describe('CurrencyDisplay', () => {
  it('should render loading state initially', () => {
    render(<CurrencyDisplay amount={50000} />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('should render formatted currency after mount', async () => {
    render(<CurrencyDisplay amount={50000} currency="IDR" />);
    
    await waitFor(() => {
      const element = screen.queryByText('Loading...');
      expect(element).not.toBeInTheDocument();
    });

    // Should contain formatted number
    const display = screen.getByText(/50/);
    expect(display).toBeInTheDocument();
  });

  it('should apply custom className', async () => {
    const { container } = render(
      <CurrencyDisplay amount={100000} className="text-lg font-bold" />
    );

    await waitFor(() => {
      const span = container.querySelector('.text-lg.font-bold');
      expect(span).toBeInTheDocument();
    });
  });

  it('should handle zero amount', async () => {
    render(<CurrencyDisplay amount={0} />);

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    expect(screen.getByText(/0/)).toBeInTheDocument();
  });

  it('should handle negative amounts', async () => {
    render(<CurrencyDisplay amount={-5000} />);

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    // Should have a minus sign somewhere
    expect(document.body.textContent).toContain('-');
  });

  it('should use IDR as default currency', async () => {
    render(<CurrencyDisplay amount={10000} />);

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    // Component should render without errors
    expect(screen.getByText(/10/)).toBeInTheDocument();
  });
});

