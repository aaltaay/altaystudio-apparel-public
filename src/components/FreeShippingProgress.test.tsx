import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FreeShippingProgress } from './FreeShippingProgress';

describe('FreeShippingProgress', () => {
  it('shows remaining amount when below threshold', () => {
    render(<FreeShippingProgress subtotal={50} />);

    expect(screen.getByText(/Add/)).toBeInTheDocument();
    expect(screen.getByText('$50.00')).toBeInTheDocument();
    expect(screen.getByText(/more for FREE shipping/)).toBeInTheDocument();
  });

  it('shows success message when threshold is met', () => {
    render(<FreeShippingProgress subtotal={100} />);

    expect(screen.getByText(/You've earned FREE shipping!/)).toBeInTheDocument();
  });

  it('shows success message when above threshold', () => {
    render(<FreeShippingProgress subtotal={150} />);

    expect(screen.getByText(/You've earned FREE shipping!/)).toBeInTheDocument();
  });

  it('renders progress bar with correct aria attributes', () => {
    render(<FreeShippingProgress subtotal={50} />);

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '50');
    expect(progressBar).toHaveAttribute('aria-valuemin', '0');
    expect(progressBar).toHaveAttribute('aria-valuemax', '100');
  });

  it('shows 100% progress when at threshold', () => {
    render(<FreeShippingProgress subtotal={100} />);

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '100');
  });

  it('caps progress at 100% when above threshold', () => {
    render(<FreeShippingProgress subtotal={200} />);

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '100');
  });

  it('shows 0% progress when subtotal is 0', () => {
    render(<FreeShippingProgress subtotal={0} />);

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '0');
  });

  it('shows correct remaining amount at edge values', () => {
    render(<FreeShippingProgress subtotal={99.99} />);

    expect(screen.getByText('$0.01')).toBeInTheDocument();
  });
});
