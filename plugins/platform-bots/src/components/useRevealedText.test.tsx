import { act, render, screen } from '@testing-library/react';
import { useRevealedText } from './useRevealedText';

const Probe = ({ active }: { active: boolean }) => {
  const shown = useRevealedText('abcdef', active);
  return <span>{shown}</span>;
};

describe('useRevealedText', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows the full text when idle', () => {
    render(<Probe active={false} />);
    expect(screen.getByText('abcdef')).toBeInTheDocument();
  });

  it('reveals the text while active', () => {
    render(<Probe active />);
    expect(screen.queryByText('abcdef')).not.toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(screen.getByText('abcdef')).toBeInTheDocument();
  });
});
