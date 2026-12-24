import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowDown, Send } from 'lucide-react';
import { USE_MOCK } from '../config/env.js';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ErrorState } from '../components/common/ErrorState.jsx';
import { LiveBadge } from '../components/common/LiveBadge.jsx';
import { Skeleton } from '../components/common/Skeleton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useChat } from '../hooks/useChat.js';
import { useMatchCentre } from '../hooks/useMatchCentre.js';
import { formatTime, groupConsecutive, MAX_LENGTH } from '../utils/chat.js';

function initials(name = '?') {
  return String(name).trim().slice(0, 2).toUpperCase();
}

export function ChatPage() {
  const { user, isAuthenticated, loginDemoFan } = useAuth();
  const chat = useChat('demo');
  const centre = useMatchCentre('demo');

  const [draft, setDraft] = useState('');
  const [showJumpBtn, setShowJumpBtn] = useState(false);
  const logRef = useRef(null);
  const nearBottomRef = useRef(true);

  const groups = groupConsecutive(chat.messages);

  function handleScroll() {
    const el = logRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const isNear = distance < 80;
    nearBottomRef.current = isNear;
    if (isNear) setShowJumpBtn(false);
  }

  function jumpToBottom() {
    const el = logRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    nearBottomRef.current = true;
    setShowJumpBtn(false);
  }

  useEffect(() => {
    if (nearBottomRef.current) {
      jumpToBottom();
    } else if (chat.messages.length > 0) {
      setShowJumpBtn(true);
    }
  }, [chat.messages.length]);

  async function handleSend() {
    if (!draft.trim() || chat.sending || chat.retryAfter > 0) return;
    const ok = await chat.send(draft);
    // Keep text in input on any failure so the user does not lose it.
    if (ok) {
      setDraft('');
      nearBottomRef.current = true;
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  const charCount = draft.length;
  const nearLimit = charCount > MAX_LENGTH - 25;

  return (
    <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 'var(--text-3xl)' }}>Fan Chat</h1>
          <p className="muted" style={{ margin: 0, fontSize: 'var(--text-sm)' }}>
            {centre.match?.title || 'Demo Match'}
          </p>
        </div>
        <LiveBadge label="Live" />
      </div>

      {!isAuthenticated ? (
        <Card style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          <div>
            <strong>Log in to chat</strong>
            <div className="muted" style={{ fontSize: 'var(--text-xs)' }}>
              You can read messages below while signed out.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <Link to="/login" className="kb-btn kb-btn-primary">Log in</Link>
            {USE_MOCK ? <Button onClick={() => loginDemoFan()}>Use demo fan</Button> : null}
          </div>
        </Card>
      ) : null}

      <div className="chat-layout">
        <Card className="chat-centered" style={{ display: 'grid', gap: 'var(--space-3)', position: 'relative' }}>
          {chat.error && chat.messages.length === 0 ? (
            <ErrorState message={chat.error.message || 'Could not load chat.'} onRetry={chat.reload} />
          ) : chat.loading ? (
            <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
              <Skeleton height={44} width="65%" />
              <Skeleton height={44} width="50%" style={{ justifySelf: 'end' }} />
              <Skeleton height={44} width="70%" />
            </div>
          ) : (
            <div
              ref={logRef}
              onScroll={handleScroll}
              role="log"
              aria-live="polite"
              aria-label="Fan chat messages"
              className="chat-log"
            >
              {groups.length === 0 ? (
                <EmptyState title="Be the first to cheer!" description="Send a message to kick off the chat." />
              ) : (
                groups.map((group) => {
                  if (group.isSystem) {
                    return (
                      <div key={group.id} className="chat-system-chip">
                        {group.messages[0].text}
                      </div>
                    );
                  }

                  const isOwn = user && group.userId === user.id;
                  return (
                    <div
                      key={group.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isOwn ? 'flex-end' : 'flex-start',
                        gap: 4,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--text-xs)' }}>
                        {!isOwn ? (
                          <span className="initials-avatar" style={{ width: 24, height: 24, fontSize: '0.65rem' }}>
                            {initials(group.name)}
                          </span>
                        ) : null}
                        <span className="muted" style={{ fontWeight: 600 }}>{group.name}</span>
                        <span className="muted">{formatTime(group.messages[0].createdAt)}</span>
                      </div>

                      {group.messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`chat-bubble ${isOwn ? 'chat-bubble-own' : 'chat-bubble-other'}`}
                        >
                          {msg.text}
                        </div>
                      ))}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {showJumpBtn ? (
            <button
              type="button"
              className="kb-btn kb-btn-primary"
              onClick={jumpToBottom}
              style={{
                position: 'absolute',
                right: 'var(--space-4)',
                bottom: '9.5rem',
                minHeight: '36px',
                borderRadius: '999px',
              }}
            >
              <ArrowDown size={14} /> New messages
            </button>
          ) : null}

          {chat.retryAfter > 0 ? (
            <div
              role="status"
              style={{
                padding: 'var(--space-2) var(--space-3)',
                borderRadius: '10px',
                background: 'rgba(229,181,59,0.16)',
                color: 'var(--gold)',
                fontSize: 'var(--text-sm)',
                fontWeight: 600,
              }}
            >
              Slow down. You can send again in {chat.retryAfter}s
            </div>
          ) : null}

          <div className="chat-composer">
            <label htmlFor="chat-input" className="sr-only">
              Write a chat message
            </label>
            <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'flex-end' }}>
              <textarea
                id="chat-input"
                rows={1}
                className="chat-textarea"
                placeholder={isAuthenticated ? 'Cheer your team...' : 'Log in to send a message'}
                disabled={!isAuthenticated}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (chat.blocked) chat.clearBlocked();
                }}
                onKeyDown={handleKeyDown}
              />
              <Button
                variant="primary"
                aria-label="Send message"
                loading={chat.sending}
                disabled={!isAuthenticated || chat.retryAfter > 0 || !draft.trim()}
                onClick={handleSend}
                style={{ flexShrink: 0 }}
              >
                <Send size={17} />
              </Button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 'var(--text-xs)' }}>
              {chat.blocked ? (
                <span role="alert" style={{ color: 'var(--live)', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                  <AlertTriangle size={14} />
                  {chat.blocked}
                </span>
              ) : chat.error?.message && chat.messages.length > 0 ? (
                <span role="alert" style={{ color: 'var(--live)', fontWeight: 600 }}>
                  {chat.error.message}
                </span>
              ) : (
                <span className="muted">Enter to send · Shift+Enter for new line</span>
              )}
              <span
                className="tabular-score"
                style={{ color: nearLimit ? 'var(--live)' : 'var(--muted)', fontWeight: nearLimit ? 700 : 400 }}
              >
                {charCount}/{MAX_LENGTH}
              </span>
            </div>
          </div>
        </Card>

        {/* Live score mini card on desktop */}
        <aside aria-label="Live score summary">
          <Card style={{ display: 'grid', gap: 'var(--space-2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="muted" style={{ fontSize: 'var(--text-xs)', fontWeight: 700 }}>LIVE SCORE</span>
              <LiveBadge />
            </div>
            <div className="tabular-score" style={{ fontSize: 'var(--text-3xl)', fontWeight: 800, color: 'var(--accent)' }}>
              {centre.score.runs}/{centre.score.wickets}
            </div>
            <div className="muted tabular-score" style={{ fontSize: 'var(--text-sm)' }}>
              {centre.score.overs} ov • RR {centre.score.runRate}
            </div>
            <Link to="/match/demo" className="kb-btn" style={{ marginTop: 'var(--space-1)' }}>
              Open Match Centre
            </Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}
