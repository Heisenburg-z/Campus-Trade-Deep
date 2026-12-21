import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { TextDecoder, TextEncoder } from 'util';

jest.mock('@react-oauth/google', () => ({
  GoogleOAuthProvider: ({ children }) => children,
  GoogleLogin: () => null
}));

jest.mock('axios', () => ({ get: jest.fn(), post: jest.fn() }));

jest.mock('./userDashboard', () => ({
  __esModule: true,
  default: () => <div>Signed-in dashboard</div>
}));

global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

const App = require('./App').default;
const axios = require('axios');

beforeEach(() => {
  window.history.replaceState({}, '', '/');
  window.localStorage.clear();
  jest.clearAllMocks();
});

test('home Browse Items opens the labeled Marketplace preview', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('link', { name: 'Browse Items' }));
  expect(window.location.pathname).toBe('/marketplace');
  expect(screen.getByRole('heading', { name: 'Marketplace', level: 1 })).toBeTruthy();
  expect(screen.getByText(/examples, not items available to buy/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Message' })).toBeNull();
});

test('opening Marketplace directly renders the same preview', () => {
  window.history.replaceState({}, '', '/marketplace');
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Sample listings' })).toBeTruthy();
});

test('mobile navigation links to Marketplace and does not advertise Courses', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
  expect(screen.queryByRole('link', { name: 'Courses' })).toBeNull();
  fireEvent.click(screen.getAllByRole('link', { name: 'Marketplace' }).at(-1));
  expect(window.location.pathname).toBe('/marketplace');
});

test('Messages preserves the destination through sign-in', async () => {
  axios.post.mockResolvedValue({ data: { token: 'test-only', user: { username: 'Student' } } });
  axios.get.mockResolvedValue({ data: { username: 'Student' } });
  render(<App />);
  fireEvent.click(screen.getByRole('link', { name: 'Messages' }));
  expect(window.location.pathname).toBe('/login');
  const email = document.querySelector('input[type="email"]');
  const password = document.querySelector('input[type="password"]');
  fireEvent.change(email, { target: { value: 'student@example.com' } });
  fireEvent.change(password, { target: { value: 'testing123' } });
  fireEvent.submit(email.closest('form'));
  expect(await screen.findByText('Signed-in dashboard', {}, { timeout: 2500 })).toBeTruthy();
  expect(window.location.pathname + window.location.search).toBe('/dashboard?tab=messages');
});

test('unknown routes offer a return to Marketplace', () => {
  window.history.replaceState({}, '', '/missing-page');
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeTruthy();
  fireEvent.click(screen.getByRole('link', { name: 'Go to Marketplace' }));
  expect(screen.getByRole('heading', { name: 'Sample listings' })).toBeTruthy();
});
