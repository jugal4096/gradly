import "./WorkspaceLoader.css";

interface WorkspaceLoaderProps {
  message?: string;
}

export default function WorkspaceLoader({ message = "Preparing your Gradly workspace" }: WorkspaceLoaderProps) {
  return (
    <main className="gradly-workspace-loader" role="status" aria-live="polite" aria-label={message}>
      <div className="gradly-loader-orbit gradly-loader-orbit-one" aria-hidden="true" />
      <div className="gradly-loader-orbit gradly-loader-orbit-two" aria-hidden="true" />
      <section className="gradly-loader-card">
        <div className="gradly-loader-brand">
          <span className="gradly-loader-mark" aria-hidden="true">
            <svg viewBox="0 0 48 48" fill="none">
              <path d="M7 17.5 24 8l17 9.5-17 9.2L7 17.5Z" fill="currentColor"/>
              <path d="M13 22v9c6.2 4.7 15.8 4.7 22 0v-9l-11 6-11-6Z" fill="currentColor" opacity=".9"/>
              <path d="M39 19v11" stroke="#FFE08A" strokeWidth="2.8" strokeLinecap="round"/>
              <circle cx="39" cy="33" r="2.7" fill="#FFE08A"/>
            </svg>
          </span>
          <span className="gradly-loader-wordmark">gradly<span>.</span><small>STUDENT SPACE</small></span>
        </div>
        <div className="gradly-loader-visual" aria-hidden="true">
          <span className="gradly-loader-ring gradly-loader-ring-back"/>
          <span className="gradly-loader-ring gradly-loader-ring-front"/>
          <span className="gradly-loader-core"><svg viewBox="0 0 48 48" fill="none"><path d="M10 17.5 24 10l14 7.5-14 7.7-14-7.7Z" fill="currentColor"/><path d="M15 21v8c5.2 4 12.8 4 18 0v-8l-9 5-9-5Z" fill="currentColor" opacity=".8"/></svg></span>
          <i className="gradly-loader-spark gradly-loader-spark-one"/><i className="gradly-loader-spark gradly-loader-spark-two"/>
        </div>
        <span className="gradly-loader-eyebrow">YOUR ACADEMIC COMPANION</span>
        <h1>{message}<span className="gradly-loader-ellipsis">...</span></h1>
        <p>Getting everything ready. Your progress is safe.</p>
        <div className="gradly-loader-progress" aria-hidden="true"><span/></div>
        <div className="gradly-loader-foot"><span className="gradly-loader-pulse"/> SECURE SESSION · PLEASE WAIT</div>
      </section>
      <span className="gradly-loader-decoration gradly-loader-decoration-left" aria-hidden="true">LEARN · TRACK · GROW</span>
      <span className="gradly-loader-decoration gradly-loader-decoration-right" aria-hidden="true">MADE FOR YOUR NEXT CHAPTER</span>
    </main>
  );
}
