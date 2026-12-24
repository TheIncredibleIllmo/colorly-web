import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SwatchStrip } from './SwatchStrip';

describe('SwatchStrip', () => {
  it('renders nothing when given no colors', () => {
    const { container } = render(<SwatchStrip colors={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders equal-width color parts with no gaps inside a rounded-lg border strip', () => {
    render(<SwatchStrip colors={['#111111', '#222222', '#333333']} testId="strip" />);

    const root = screen.getByTestId('strip');
    const bar = root.firstElementChild;
    expect(bar).toHaveClass('flex', 'h-12', 'overflow-hidden', 'rounded-lg', 'border');

    const segments = root.querySelectorAll('span[style]');
    expect(segments).toHaveLength(3);
    expect(segments[0]).toHaveClass('h-full', 'flex-1');
    expect(segments[0]).toHaveStyle({ backgroundColor: '#111111' });
    expect(segments[2]).toHaveStyle({ backgroundColor: '#333333' });
  });

  it('uses the 2rem height for small card strips and shows +N when colors exceed max', () => {
    render(
      <SwatchStrip
        colors={['#111111', '#222222', '#333333', '#444444', '#555555']}
        max={3}
        size="sm"
        testId="strip"
        overflowTestId="strip-overflow"
      />,
    );

    const root = screen.getByTestId('strip');
    expect(root.firstElementChild).toHaveClass('h-8');
    expect(root.querySelectorAll('span[style]')).toHaveLength(3);
    expect(screen.getByTestId('strip-overflow')).toHaveTextContent('+2');
  });

  it('omits the +N label when the number of colors fits within max', () => {
    render(<SwatchStrip colors={['#111111', '#222222']} max={3} overflowTestId="strip-overflow" />);
    expect(screen.queryByTestId('strip-overflow')).not.toBeInTheDocument();
  });

  it('shows the clear hatch for a color-less entry', () => {
    render(<SwatchStrip colors={['#111111', null]} testId="strip" />);
    const segments = screen.getByTestId('strip').firstElementChild?.querySelectorAll('span');
    expect(segments).toHaveLength(2);
    expect(segments?.[1]).toHaveClass('swatch-clear');
  });
});
