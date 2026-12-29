import { Component, type ReactNode } from 'react';

/** If a screen ever fails, say so and offer a restart. Without this React removes everything and leaves a blank page. */
export class Safe extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  override render() {
    if (!this.state.broken) return this.props.children;
    return <div role="alert" style={{ position: 'fixed', inset: 0, display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 16, padding: 24, textAlign: 'center', color: '#fff', background: '#0b2a66' }}>
      <b>Something went wrong. Please restart the game.</b>
      <button style={{ padding: '14px 28px', borderRadius: 12, border: 0, background: '#fff', color: '#0b2a66', fontWeight: 800 }} onClick={() => location.reload()}>Restart</button>
    </div>;
  }
}
