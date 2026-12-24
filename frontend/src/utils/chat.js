export const MAX_LENGTH = 200;

export function normalizeText(text = '') {
  return String(text).replace(/\s+/g, ' ').trim();
}

export function validateMessage(text = '') {
  const clean = normalizeText(text);
  if (!clean) return 'Message cannot be empty.';
  if (clean.length > MAX_LENGTH) {
    return `Message must be ${MAX_LENGTH} characters or fewer.`;
  }
  return '';
}

/**
 * Merge messages, de-duplicate by id, and return a new array sorted by createdAt ascending.
 */
export function mergeMessages(existing = [], incoming = []) {
  const byId = new Map();
  for (const msg of existing) {
    if (msg?.id) byId.set(String(msg.id), msg);
  }
  for (const msg of incoming) {
    if (msg?.id) byId.set(String(msg.id), msg);
  }
  return [...byId.values()].sort(
    (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
  );
}

/**
 * Group consecutive messages from the same non-system user within 2 minutes.
 */
export function groupConsecutive(messages = []) {
  const groups = [];
  const TWO_MIN_MS = 2 * 60 * 1000;

  for (const msg of messages) {
    const isSystem = msg.userId === 'sys' || msg.role === 'system';
    const prevGroup = groups[groups.length - 1];
    const msgTime = new Date(msg.createdAt || 0).getTime();

    if (
      !isSystem &&
      prevGroup &&
      !prevGroup.isSystem &&
      prevGroup.userId === msg.userId &&
      msgTime - prevGroup.lastTime <= TWO_MIN_MS
    ) {
      prevGroup.messages.push(msg);
      prevGroup.lastTime = msgTime;
    } else {
      groups.push({
        id: msg.id,
        userId: msg.userId,
        name: msg.name || msg.userName || 'Fan',
        isSystem,
        lastTime: msgTime,
        messages: [msg],
      });
    }
  }

  return groups;
}

export function formatTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}
