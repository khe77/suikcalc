import { describe, test, expect, afterEach, beforeAll } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import App from './App';

beforeAll(() => {
  // Recharts ResponsiveContainer relies on ResizeObserver. jsdom doesn't
  // implement it — install a no-op so the component tree can mount.
  class ResizeObserverMock {
    observe() { /* noop */ }
    unobserve() { /* noop */ }
    disconnect() { /* noop */ }
  }
  globalThis.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver;
});

afterEach(cleanup);

describe('App composition', () => {
  test('renders all four result card titles', () => {
    render(<App />);
    // getByText throws if a node is missing, so these calls are the assertion.
    expect(screen.getByText('최종 평가액')).toBeTruthy();
    expect(screen.getByText('총 원금')).toBeTruthy();
    expect(screen.getByText('총 수익')).toBeTruthy();
    expect(screen.getByText('총 출금액')).toBeTruthy();
  });

  test('renders the app header and tagline', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'suikcalc' })).toBeTruthy();
    expect(screen.getByText('투자 수익률 시나리오 시뮬레이터')).toBeTruthy();
  });

  test('snapshot lifecycle: restore/clear disabled → enabled after take → disabled after clear', () => {
    render(<App />);
    const restore = screen.getByRole('button', { name: '스냅샷으로 복원' }) as HTMLButtonElement;
    const clear   = screen.getByRole('button', { name: '스냅샷 해제' }) as HTMLButtonElement;

    // Initial: no snapshot → both action buttons disabled
    expect(restore.disabled).toBe(true);
    expect(clear.disabled).toBe(true);

    // Take a snapshot
    fireEvent.click(screen.getByRole('button', { name: '스냅샷 저장' }));
    expect(restore.disabled).toBe(false);
    expect(clear.disabled).toBe(false);

    // Clear the snapshot — back to initial state
    fireEvent.click(clear);
    expect(restore.disabled).toBe(true);
    expect(clear.disabled).toBe(true);
  });
});
