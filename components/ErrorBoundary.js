import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    // Ignore MetaMask / browser extension errors entirely
    const msg = error?.message || "";
    if (
      msg.includes("MetaMask") ||
      msg.includes("chrome-extension") ||
      msg.includes("ethereum") ||
      msg.includes("web3")
    ) {
      return { hasError: false };
    }
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    const msg = error?.message || "";
    // Silently swallow extension errors
    if (
      msg.includes("MetaMask") ||
      msg.includes("chrome-extension") ||
      msg.includes("ethereum") ||
      msg.includes("web3")
    ) {
      return;
    }
    console.error("App error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: "100vh",
          background: "#0a0a0b",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 16,
          fontFamily: "DM Sans, sans-serif",
          color: "#f0ede8",
          padding: 32,
          textAlign: "center",
        }}>
          <div style={{ fontSize: 32, opacity: 0.3 }}>◈</div>
          <div style={{ fontSize: 18, fontWeight: 500 }}>Something went wrong</div>
          <div style={{ fontSize: 13, color: "#9896a0", maxWidth: 400 }}>
            {this.state.error?.message || "Unknown error"}
          </div>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            style={{
              marginTop: 8,
              padding: "10px 20px",
              background: "transparent",
              border: "1px solid rgba(255,255,255,0.13)",
              borderRadius: 8,
              color: "#f0ede8",
              cursor: "pointer",
              fontSize: 14,
              fontFamily: "inherit",
            }}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
