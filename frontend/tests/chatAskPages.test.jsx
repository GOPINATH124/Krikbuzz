import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../src/services/api.js', () => ({
  getChatMessages: vi.fn(async () => []),
  sendChat: vi.fn(),
  askMatch: vi.fn(),
  getMatches: vi.fn(async () => []),
  getBalls: vi.fn(async () => []),
  getHealth: vi.fn(async () => ({ status: 'ok' })),
  login: vi.fn(),
}));

import { askMatch, getChatMessages, sendChat } from '../src/services/api.js';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { clearToken, setToken } from '../src/services/tokenStore.js';
import { ChatPage } from '../src/pages/ChatPage.jsx';
import { AskPage } from '../src/pages/AskPage.jsx';

describe('ChatPage & AskPage', () => {
  let container;
  let root;

  beforeEach(() => {
    vi.clearAllMocks();
    clearToken();
    window.localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('ChatPage shows login card when logged out', async () => {
    await act(async () => {
      root.render(
        <AuthProvider>
          <MemoryRouter>
            <ChatPage />
          </MemoryRouter>
        </AuthProvider>
      );
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(container.textContent).toContain('Log in to chat');
  });

  it('ChatPage handles 422 moderation (keeps text, does not add) and 429 countdown', async () => {
    setToken('tok-1');
    window.localStorage.setItem(
      'krikbuzz_user',
      JSON.stringify({ id: 'u1', email: 'fan@krikbuzz.local', name: 'Demo Fan', role: 'fan' })
    );
    getChatMessages.mockResolvedValue([]);

    await act(async () => {
      root.render(
        <AuthProvider>
          <MemoryRouter>
            <ChatPage />
          </MemoryRouter>
        </AuthProvider>
      );
    });
    await act(async () => {
      await Promise.resolve();
    });

    const textarea = container.querySelector('#chat-input');
    const sendBtn = container.querySelector('button[aria-label="Send message"]');

    // Type text using native setter so React picks up change
    const setValue = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
    await act(async () => {
      setValue.call(textarea, 'You idiot');
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    });

    // 422 moderation error
    sendChat.mockRejectedValueOnce({ status: 422, message: 'Message blocked by moderation' });
    await act(async () => {
      sendBtn.click();
      await Promise.resolve();
    });
    expect(container.textContent).toContain('Message blocked by moderation');
    expect(textarea.value).toBe('You idiot');

    // 429 rate-limit error
    sendChat.mockRejectedValueOnce({ status: 429, retryAfter: 7, message: 'Rate limited' });
    await act(async () => {
      sendBtn.click();
      await Promise.resolve();
    });
    expect(container.textContent).toContain('Slow down. You can send again in 7s');
    expect(sendBtn.disabled).toBe(true);
  });

  it('AskPage sends chip question, renders refusal normally, and Retry works on network error', async () => {
    askMatch.mockResolvedValueOnce("I can only answer from this match's data, and I don't have that.");

    await act(async () => {
      root.render(
        <MemoryRouter>
          <AskPage />
        </MemoryRouter>
      );
    });

    const chip = [...container.querySelectorAll('button.kb-chip')][0];
    await act(async () => {
      chip.click();
      await Promise.resolve();
    });

    expect(container.textContent).toContain("I can only answer from this match's data");
    expect(container.querySelectorAll('.chat-bubble-error').length).toBe(0);

    // Network error + Retry
    askMatch
      .mockRejectedValueOnce({ status: 0, message: 'Cannot reach the server' })
      .mockResolvedValueOnce('The top scorer is K. Nair with 50 runs.');

    await act(async () => {
      chip.click();
      await Promise.resolve();
    });
    expect(container.textContent).toContain('I could not reach the server');

    const retryBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Retry')
    );
    await act(async () => {
      retryBtn.click();
      await Promise.resolve();
    });
    expect(container.textContent).toContain('The top scorer is K. Nair with 50 runs.');
  });
});
