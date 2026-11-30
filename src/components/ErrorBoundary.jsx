import React from "react";

export default class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="app">
        <section className="card">
          <h2>Something went wrong</h2>
          <button type="button" onClick={() => location.assign("/")}>Reload</button>
        </section>
      </main>
    );
  }
}
