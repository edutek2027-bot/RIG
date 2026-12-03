import { Component, type ReactNode } from 'react';

/** Instead of a blank white page, show what went wrong and offer a way out. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return <Crash message={String(this.state.error?.message || this.state.error)} />;
  }
}

export function Crash({ message }: { message: string }) {
  const reset = () => {
    try {
      localStorage.removeItem('rig.data.v1');
      sessionStorage.clear();
    } catch {
      /* ignore */
    }
    location.hash = '';
    location.reload();
  };
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: 24, maxWidth: 480, margin: '40px auto', color: '#222' }}>
      <h1 style={{ fontSize: 22, marginBottom: 8 }}>RIG</h1>
      <p style={{ marginBottom: 12 }}>Something went wrong · Ein Fehler ist aufgetreten · Bir hata oluştu</p>
      <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, background: '#f2f2f0', padding: 12, borderRadius: 8 }}>{message}</pre>
      <button onClick={() => location.reload()} style={{ marginTop: 16, padding: '10px 16px', borderRadius: 10, border: '1px solid #ccc', background: '#fff' }}>
        Reload
      </button>{' '}
      <button onClick={reset} style={{ marginTop: 16, padding: '10px 16px', borderRadius: 10, border: 0, background: '#3a6650', color: '#fff' }}>
        Reset local data
      </button>
    </div>
  );
}
