import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import axios from 'axios';
import EnhancedMessagesTab from './EnhancedMessagesTab';

jest.mock('axios', () => ({ get: jest.fn(), post: jest.fn() }));

const user = { user_id: 'buyer', username: 'Buyer' };
const conversations = [
  { conversation_id: 'thread-a', participant1: 'Buyer', participant2: 'Alex' },
  { conversation_id: 'thread-b', participant1: 'Buyer', participant2: 'Sam' }
];

beforeEach(() => {
  jest.clearAllMocks();
  Element.prototype.scrollIntoView = jest.fn();
  axios.get.mockImplementation(url => Promise.resolve({
    data: url.endsWith('/conversations') ? conversations : []
  }));
});

const message = (content, conversation_id = 'thread-a') => ({
  conversation_id, content, message_id: 'msg-1', sender_id: 'buyer', sent_at: '2026-12-21T10:00:00Z'
});

async function compose(content) {
  const field = await screen.findByPlaceholderText('Type your message...');
  await screen.findByText('Start a conversation');
  fireEvent.change(field, { target: { value: content } });
  return field;
}

const send = () => fireEvent.click(screen.getByLabelText('Send message'));

test('a completed send renders the saved message and clears the draft', async () => {
  axios.post.mockResolvedValue({ data: message('Is this book still available?') });
  render(<EnhancedMessagesTab user={user} />);
  const field = await compose('  Is this book still available?  ');
  send();
  await screen.findAllByText('Is this book still available?');
  expect(field.value).toBe('');
  expect(axios.post.mock.calls[0][1]).toEqual({
    conversationId: 'thread-a', content: 'Is this book still available?'
  });
});

test('a failed send leaves the same draft available for retry', async () => {
  axios.post.mockRejectedValueOnce(new Error('temporary failure'));
  axios.post.mockResolvedValueOnce({ data: message('Could we meet on campus?') });
  render(<EnhancedMessagesTab user={user} />);
  const field = await compose('Could we meet on campus?');
  send();
  expect((await screen.findByRole('alert')).textContent).toMatch(/try again/);
  expect(field.value).toBe('Could we meet on campus?');
  send();
  await screen.findAllByText('Could we meet on campus?');
  expect(field.value).toBe('');
  expect(axios.post).toHaveBeenCalledTimes(2);
});

test('a delayed send updates the original thread without touching the newly selected thread', async () => {
  let finishSend;
  axios.post.mockImplementation(() => new Promise(resolve => { finishSend = resolve; }));
  render(<EnhancedMessagesTab user={user} />);
  await compose('Alex-only message');
  send();
  send();
  expect(axios.post).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText('Sam'));
  await compose('Draft for Sam');
  await act(async () => { finishSend({ data: message('Alex-only message') }); });
  const displayed = screen.getAllByText('Alex-only message');
  expect(displayed).toHaveLength(1); // Inbox summary, not a bubble in Sam's thread.
  expect(screen.getByPlaceholderText('Type your message...').value).toBe('Draft for Sam');
});
