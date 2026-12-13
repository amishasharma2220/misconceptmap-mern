import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { learnApi } from "../api/services";
import { errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import Alert from "../components/Alert";
import ProgressBar from "../components/ProgressBar";

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([learnApi.dashboard(), learnApi.subjects()])
      .then(([d, s]) => {
        setData(d);
        setSubjects(s);
      })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <Alert message={error} />;
  if (!data) return <p className="muted">Loading dashboard...</p>;

  return (
    <>
      <div className="row-between">
        <h1>Hi {user.name}</h1>
        <Link to="/practice" className="btn">Start practising</Link>
      </div>

      <div className="stats">
        <div className="card stat">
          <span className="stat-label">Questions answered</span>
          <span className="stat-value">{data.attempts}</span>
        </div>
        <div className="card stat">
          <span className="stat-label">Accuracy</span>
          <span className="stat-value">{data.accuracy}%</span>
        </div>
        <div className="card stat">
          <span className="stat-label">Concepts mastered</span>
          <span className="stat-value">{data.conceptsMastered}</span>
          <span className="muted small">of {data.totalConcepts}</span>
        </div>
        <Link to="/misconceptions" className="card stat">
          <span className="stat-label">Active misconceptions</span>
          <span className={`stat-value ${data.activeMisconceptions ? "danger" : ""}`}>{data.activeMisconceptions}</span>
        </Link>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2>Subjects</h2>
          {subjects.map((s) => (
            <div key={s.code} className="subject-row">
              <div className="row-between">
                <span>{s.name}</span>
                <span className="muted small">{s.mastered}/{s.concepts} mastered · {s.questions} questions</span>
              </div>
              <ProgressBar value={s.averageMastery} />
            </div>
          ))}
        </section>

        <section className="card">
          <h2>Misconceptions to fix</h2>
          {data.topMisconceptions.length === 0 ? (
            <p className="muted">None right now.</p>
          ) : (
            <ul className="plain">
              {data.topMisconceptions.map((m) => (
                <li key={m.slug} className="row-between">
                  <span>{m.title}</span>
                  <span className="muted small">{m.hits}×</span>
                </li>
              ))}
            </ul>
          )}
          <h2 className="spaced">Weakest concepts</h2>
          {data.weakestConcepts.length === 0 ? (
            <p className="muted">Answer some questions to see these.</p>
          ) : (
            <ul className="plain">
              {data.weakestConcepts.map((c) => (
                <li key={c.slug} className="row-between">
                  <span>{c.name} <span className="muted small">({c.subject})</span></span>
                  <span className="muted small">{c.mastery}%</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
