import React from 'react';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

// Keep DOM clean between tests
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

// Plotly is heavy; provide a lightweight stub for rendering assertions
vi.mock('react-plotly.js', () => ({
  __esModule: true,
  default: () => <div data-testid="plotly-chart" />,
}));

// jsdom missing scrollIntoView; stub to avoid errors
Object.defineProperty(global.HTMLElement.prototype, 'scrollIntoView', {
  value: vi.fn(),
  writable: true,
});
