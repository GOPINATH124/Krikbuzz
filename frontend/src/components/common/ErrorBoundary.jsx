import { Component } from 'react';
import { Button } from './Button.jsx';
import { Card } from './Card.jsx';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('[ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 'var(--space-6) var(--space-4)', maxWidth: 480, margin: '0 auto' }}>
          <Card style={{ textAlign: 'center', display: 'grid', gap: 'var(--space-3)', padding: 'var(--space-6)' }}>
            <h1 style={{ margin: 0, fontSize: 'var(--text-2xl)' }}>Something went wrong</h1>
            <p className="muted" style={{ margin: 0 }}>
              The app hit an unexpected error. Please reload the page.
            </p>
            <div>
              <Button variant="primary" onClick={() => window.location.reload()}>
                Reload
              </Button>
            </div>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
