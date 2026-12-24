import { describe, it, expect } from 'vitest';
import {
  groupConsecutive,
  MAX_LENGTH,
  mergeMessages,
  normalizeText,
  validateMessage,
} from '../src/utils/chat.js';
import { EXAMPLE_QUESTIONS, isLikelyEmpty } from '../src/utils/ask.js';

describe('chat.js & ask.js pure helpers', () => {
  it('validates and normalizes chat messages', () => {
    expect(normalizeText('  hello   world  ')).toBe('hello world');
    expect(validateMessage('   ')).not.toBe('');
    expect(validateMessage('a'.repeat(MAX_LENGTH + 1))).not.toBe('');
    expect(validateMessage('Great six!')).toBe('');
  });

  it('merges messages with de-duplication and ascending order', () => {
    const a = [{ id: '2', text: 'second', createdAt: '2026-12-24T10:02:00Z' }];
    const b = [
      { id: '1', text: 'first', createdAt: '2026-12-24T10:01:00Z' },
      { id: '2', text: 'second-dup', createdAt: '2026-12-24T10:02:00Z' },
    ];
    const merged = mergeMessages(a, b);
    expect(merged.map((m) => m.id)).toEqual(['1', '2']);
  });

  it('groups consecutive messages from the same user within 2 minutes', () => {
    const groups = groupConsecutive([
      { id: '1', userId: 'u1', name: 'Aarav', text: 'hi', createdAt: '2026-12-24T10:00:00Z' },
      { id: '2', userId: 'u1', name: 'Aarav', text: 'there', createdAt: '2026-12-24T10:01:00Z' },
      { id: '3', userId: 'sys', name: 'System', text: 'WICKET!', createdAt: '2026-12-24T10:01:30Z' },
      { id: '4', userId: 'u1', name: 'Aarav', text: 'oh no', createdAt: '2026-12-24T10:01:45Z' },
    ]);
    expect(groups).toHaveLength(3);
    expect(groups[0].messages).toHaveLength(2);
    expect(groups[1].isSystem).toBe(true);
  });

  it('ask.js validates empty or oversized questions', () => {
    expect(EXAMPLE_QUESTIONS.length).toBeGreaterThanOrEqual(5);
    expect(isLikelyEmpty('')).toBe(true);
    expect(isLikelyEmpty('x'.repeat(201))).toBe(true);
    expect(isLikelyEmpty('Who is the top scorer?')).toBe(false);
  });
});
