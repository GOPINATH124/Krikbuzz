import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Send, Sparkles } from 'lucide-react';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { Chip } from '../components/common/Chip.jsx';
import { useAsk } from '../hooks/useAsk.js';
import { EXAMPLE_QUESTIONS, isLikelyEmpty, MAX_QUESTION_LENGTH } from '../utils/ask.js';

export function AskPage() {
  const { thread, asking, ask, retry } = useAsk('demo');
  const [question, setQuestion] = useState('');
  const logRef = useRef(null);

  useEffect(() => {
    const el = logRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [thread.length, asking]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (asking || isLikelyEmpty(question)) return;
    const text = question;
    setQuestion('');
    await ask(text);
  }

  return (
    <div className="chat-centered" style={{ display: 'grid', gap: 'var(--space-4)' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 'var(--text-3xl)' }}>Ask the Match</h1>
        <p className="muted" style={{ margin: '2px 0 0', fontSize: 'var(--text-sm)' }}>
          Answers come only from this match&apos;s data.
        </p>
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }} role="group" aria-label="Example questions">
        {EXAMPLE_QUESTIONS.map((q) => (
          <Chip key={q} disabled={asking} onClick={() => ask(q)}>
            {q}
          </Chip>
        ))}
      </div>

      <Card style={{ display: 'grid', gap: 'var(--space-3)' }}>
        <div
          ref={logRef}
          role="log"
          aria-live="polite"
          aria-label="Ask the match conversation"
          className="chat-log"
        >
          {thread.length === 0 ? (
            <div style={{ margin: 'auto', textAlign: 'center', padding: 'var(--space-4)' }}>
              <Sparkles size={28} style={{ color: 'var(--accent)', marginBottom: 'var(--space-2)' }} />
              <p className="muted" style={{ margin: 0 }}>
                Tap an example question above or ask anything about the live score.
              </p>
            </div>
          ) : (
            thread.map((item) => {
              if (item.role === 'user') {
                return (
                  <div key={item.id} className="chat-bubble chat-bubble-own">
                    {item.text}
                  </div>
                );
              }

              if (item.status === 'error') {
                return (
                  <div key={item.id} className="chat-bubble chat-bubble-error">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                      <AlertTriangle size={14} style={{ color: 'var(--live)' }} />
                      <span>{item.text}</span>
                    </div>
                    <Button
                      onClick={() => retry(item.retryQuestion)}
                      style={{ minHeight: '34px', padding: '0 0.7rem', fontSize: 'var(--text-xs)' }}
                    >
                      Retry
                    </Button>
                  </div>
                );
              }

              return (
                <div key={item.id} className="chat-bubble chat-bubble-other">
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      color: 'var(--accent)',
                      marginBottom: 4,
                    }}
                  >
                    <Sparkles size={12} />
                    <span>Match data</span>
                  </div>
                  <div>{item.text}</div>
                </div>
              );
            })
          )}

          {asking ? (
            <div className="chat-bubble chat-bubble-other" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <span className="typing-dots" aria-hidden="true">
                <span /><span /><span />
              </span>
              <span className="muted" style={{ fontSize: 'var(--text-xs)' }}>
                Looking at the match data...
              </span>
            </div>
          ) : null}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <label htmlFor="ask-input" className="sr-only">
            Ask a question about this match
          </label>
          <input
            id="ask-input"
            type="text"
            maxLength={MAX_QUESTION_LENGTH}
            placeholder="Ask about top scorer, sixes, run rate..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={asking}
            className="chat-textarea"
            style={{ height: '44px' }}
          />
          <Button
            type="submit"
            variant="primary"
            aria-label="Send question"
            disabled={asking || isLikelyEmpty(question)}
          >
            <Send size={17} />
          </Button>
        </form>

        <p className="muted" style={{ margin: 0, fontSize: 'var(--text-xs)' }}>
          Numbers are calculated from stored ball data.
        </p>
      </Card>
    </div>
  );
}
