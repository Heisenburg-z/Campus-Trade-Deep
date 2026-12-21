import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { TextDecoder, TextEncoder } from 'util';

jest.mock('@react-oauth/google', () => ({
  GoogleOAuthProvider: ({ children }) => children,
  GoogleLogin: () => null
}));

jest.mock('./components/EnhancedMessagesTab', () => ({
  __esModule: true,
  default: () => <h2>Mock conversations</h2>
}));

global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

const App = require('./App').default;
const originalFetch = global.fetch;

beforeEach(() => {
  window.history.replaceState({}, '', '/dashboard');
  window.localStorage.setItem('campusTradeToken', 'mock-session-only');
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ user_id: 'mock-user', username: 'Campus Student' })
  });
});

afterEach(() => {
  global.fetch = originalFetch;
  window.localStorage.clear();
});

test('the dashboard shows honest overview and activity states instead of sample metrics', async () => {
  render(<App />);
  expect(await screen.findByText('Welcome, Campus Student')).toBeTruthy();
  expect(screen.getByText(/Listing and trade totals aren’t available/)).toBeTruthy();
  expect(screen.getByText(/no activity feed to show/)).toBeTruthy();
  expect(screen.queryByText('MacBook Pro 2023')).toBeNull();
  expect(screen.queryByText('Active since')).toBeNull();
  expect(screen.getByText('Skip to dashboard content').getAttribute('href')).toBe('#dashboard-content');
  expect(screen.getByRole('main').id).toBe('dashboard-content');
});

test('section links expose the active section and preserve the URL on navigation', async () => {
  render(<App />);
  await screen.findByText('Welcome, Campus Student');
  const navigation = within(screen.getByRole('navigation', { name: 'Dashboard sections' }));
  expect(navigation.getByText('Overview').closest('a').getAttribute('aria-current')).toBe('page');
  fireEvent.click(screen.getByText('Open Messages'));
  await screen.findByText('Mock conversations');
  expect(window.location.search).toBe('?tab=messages');
  expect(navigation.getByText('Messages').closest('a').getAttribute('aria-current')).toBe('page');
  expect(navigation.getByText('Overview').closest('a').getAttribute('aria-current')).toBeNull();
  fireEvent.click(navigation.getByText('Overview'));
  expect(await screen.findByText('Welcome, Campus Student')).toBeTruthy();
  expect(window.location.search).toBe('');
});

test('a direct Messages deep link opens and identifies that section', async () => {
  window.history.replaceState({}, '', '/dashboard?tab=messages');
  render(<App />);
  expect(await screen.findByText('Mock conversations')).toBeTruthy();
  const navigation = within(screen.getByRole('navigation', { name: 'Dashboard sections' }));
  expect(navigation.getByText('Messages').closest('a').getAttribute('aria-current')).toBe('page');
});
