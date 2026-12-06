export const dynamic = "force-static";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <div className="offline-wrap">
      <div className="panel offline-card">
        <span className="brand-mark">M</span>
        <h1>You’re offline</h1>
        <p>
          My Media Universe needs a connection to load your library. Reconnect and try again — entries you
          were editing are still on the server, and nothing was lost.
        </p>
        <a href="/" className="btn btn-primary">
          Try again
        </a>
      </div>
    </div>
  );
}
