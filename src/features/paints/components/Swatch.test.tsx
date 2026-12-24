import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Swatch } from './Swatch';

describe('Swatch', () => {
  it('renders a 3rem rounded square with a border by default and hides it from assistive tech when unlabeled', () => {
    const { container } = render(<Swatch hex="#9A1115" />);
    const el = container.querySelector('span');

    expect(el).toHaveClass('size-12', 'rounded-lg', 'border');
    expect(el).toHaveStyle({ backgroundColor: '#9A1115' });
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el).not.toHaveAttribute('role');
  });

  it('exposes role="img" and aria-label when labeled', () => {
    render(<Swatch hex="#FFFFFF" size="band" label="#FFFFFF" />);

    const img = screen.getByRole('img', { name: '#FFFFFF' });
    expect(img).toHaveClass('h-28', 'w-full', 'rounded-xl', 'border');
    expect(img).not.toHaveAttribute('aria-hidden');
  });

  it('shows the clear hatch when the paint has no color', () => {
    render(<Swatch hex={null} label="Clear (no color)" />);

    const img = screen.getByRole('img', { name: 'Clear (no color)' });
    expect(img).toHaveClass('swatch-clear');
    expect(img).not.toHaveAttribute('style');
  });

  it('supports the full-height row block and compact table sizes', () => {
    const { container, rerender } = render(<Swatch hex="#112233" size="row" />);
    expect(container.querySelector('span')).toHaveClass('w-20', 'min-h-20', 'self-stretch', 'rounded-xl');

    rerender(<Swatch hex="#112233" size="compact" />);
    expect(container.querySelector('span')).toHaveClass('size-10', 'rounded-lg');

    rerender(<Swatch hex="#112233" size="sm" />);
    expect(container.querySelector('span')).toHaveClass('size-8', 'rounded-lg');
  });
});
