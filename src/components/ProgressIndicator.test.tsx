import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProgressIndicator } from './ProgressIndicator';

describe('ProgressIndicator', () => {
  const baseSteps = [
    { label: 'Product', completed: false },
    { label: 'Color', completed: false },
    { label: 'Sizes', completed: false },
    { label: 'Artwork', completed: false },
  ];

  it('renders all step labels', () => {
    render(<ProgressIndicator steps={baseSteps} currentStep={0} />);

    expect(screen.getByText('Product')).toBeInTheDocument();
    expect(screen.getByText('Color')).toBeInTheDocument();
    expect(screen.getByText('Sizes')).toBeInTheDocument();
    expect(screen.getByText('Artwork')).toBeInTheDocument();
  });

  it('shows 0% complete when no steps are completed', () => {
    render(<ProgressIndicator steps={baseSteps} currentStep={0} />);

    expect(screen.getByText('0% Complete')).toBeInTheDocument();
  });

  it('shows correct percentage when some steps are completed', () => {
    const steps = [
      { label: 'Product', completed: true },
      { label: 'Color', completed: true },
      { label: 'Sizes', completed: false },
      { label: 'Artwork', completed: false },
    ];

    render(<ProgressIndicator steps={steps} currentStep={2} />);

    expect(screen.getByText('50% Complete')).toBeInTheDocument();
  });

  it('shows 100% complete when all steps are done', () => {
    const steps = baseSteps.map(s => ({ ...s, completed: true }));

    render(<ProgressIndicator steps={steps} currentStep={4} />);

    expect(screen.getByText('100% Complete')).toBeInTheDocument();
  });

  it('has proper accessibility attributes on progress bar', () => {
    render(<ProgressIndicator steps={baseSteps} currentStep={0} />);

    const progressbar = screen.getByRole('progressbar');
    expect(progressbar).toHaveAttribute('aria-valuenow', '0');
    expect(progressbar).toHaveAttribute('aria-valuemin', '0');
    expect(progressbar).toHaveAttribute('aria-valuemax', '100');
  });

  it('has navigation role for accessibility', () => {
    render(<ProgressIndicator steps={baseSteps} currentStep={0} />);

    expect(screen.getByRole('navigation', { name: /order progress/i })).toBeInTheDocument();
  });

  it('has status role for completion percentage', () => {
    render(<ProgressIndicator steps={baseSteps} currentStep={0} />);

    expect(screen.getByRole('status')).toHaveTextContent('0% Complete');
  });
});
