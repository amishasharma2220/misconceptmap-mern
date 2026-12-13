import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { learnApi } from "../api/services";
import { errorMessage } from "../api/client";
import Alert from "../components/Alert";
import Markdown from "../components/Markdown";

const fmt = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default function Misconceptions() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [showCleared, setShowCleared] = useState(false);

  useEffect(() => {
    learnApi
      .misconceptions()
      .then(setItems)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <Alert message={error} />;
  if (!items) return <p className="muted">Loading...</p>;

  const active = items.filter((m) => m.active);
  const cleared = items.filter((m) => !m.active);

  return (
    <>
      <h1>My misconceptions</h1>
      <p className="muted">
        Wrong beliefs your answers have shown. One clears when you answer a question on the same concept correctly
        afterwards.
      </p>

      {items.length === 0 && (
        <div className="card">
          <p>None yet.</p>
          <p className="muted"><Link to="/practice">Practise a few questions</Link> to start building this list.</p>
        </div>
      )}

      {active.map((m) => (
        <div key={m.slug} className="card misconception-card">
          <div className="row-between">
            <h3>{m.title}</h3>
            <span className="badge locked">Seen {m.hits}×</span>
          </div>
          <div className="small muted">{m.subject} · {m.conceptName} · last seen {fmt(m.lastSeen)}</div>
          <Markdown>{m.explanation}</Markdown>
        </div>
      ))}

      {cleared.length > 0 && (
        <>
          <button className="link" onClick={() => setShowCleared(!showCleared)}>
            {showCleared ? "Hide" : "Show"} {cleared.length} cleared
          </button>
          {showCleared &&
            cleared.map((m) => (
              <div key={m.slug} className="card cleared">
                <div className="row-between">
                  <strong>{m.title}</strong>
                  <span className="badge mastered">Cleared</span>
                </div>
                <div className="small muted">{m.conceptName} · seen {m.hits}×</div>
              </div>
            ))}
        </>
      )}
    </>
  );
}
