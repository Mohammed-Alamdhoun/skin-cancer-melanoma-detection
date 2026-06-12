import { Component } from "react";

// Catches render-time errors anywhere below it so a single component crash
// shows a readable message instead of a blank page.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Render error:", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="app">
          <div
            className="card"
            style={{ padding: 28, marginTop: 40, borderLeft: "5px solid var(--malignant)" }}
            role="alert"
          >
            <h3 style={{ marginBottom: 8 }}>Something went wrong rendering the page</h3>
            <p style={{ color: "var(--text-muted)", lineHeight: 1.5 }}>
              {String(this.state.error?.message || this.state.error)}
            </p>
            <button
              className="btn btn--primary"
              style={{ marginTop: 18, flex: "initial" }}
              onClick={() => window.location.reload()}
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
