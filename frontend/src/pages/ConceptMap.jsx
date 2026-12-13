import { useEffect, useState } from "react";
import { learnApi } from "../api/services";
import { errorMessage } from "../api/client";
import Alert from "../components/Alert";
import ProgressBar from "../components/ProgressBar";
import SubjectPicker from "../components/SubjectPicker";
import { useSubject } from "../hooks/useSubject";

const STATE_LABEL = { mastered: "Mastered", unlocked: "Unlocked", locked: "Locked" };

export default function ConceptMap() {
  const [subject, setSubject] = useSubject();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    learnApi
      .concepts(subject)
      .then((d) => !cancelled && setData(d))
      .catch((err) => !cancelled && setError(errorMessage(err)));
    return () => {
      cancelled = true;
    };
  }, [subject]);

  const nameOf = (slug) => data?.concepts.find((c) => c.slug === slug)?.name || slug;
  const counts = (data?.concepts || []).reduce((acc, c) => ({ ...acc, [c.state]: (acc[c.state] || 0) + 1 }), {});

  return (
    <>
      <h1>Concept map</h1>
      <SubjectPicker value={subject} onChange={setSubject} />
      <p className="muted">
        A concept unlocks when its prerequisites reach 60% mastery, and counts as mastered at 85%.
      </p>
      <Alert message={error} />
      {data && (
        <>
          <p className="small">
            <span className="dot mastered" /> {counts.mastered || 0} mastered &nbsp;
            <span className="dot unlocked" /> {counts.unlocked || 0} unlocked &nbsp;
            <span className="dot locked" /> {counts.locked || 0} locked
          </p>
          <div className="concept-grid">
            {data.concepts.map((c) => (
              <div key={c.slug} className={`card concept ${c.state}`}>
                <div className="row-between">
                  <strong>{c.name}</strong>
                  <span className={`badge ${c.state}`}>{STATE_LABEL[c.state]}</span>
                </div>
                <p className="small muted">{c.description}</p>
                <ProgressBar value={c.mastery} />
                <div className="small muted">
                  Mastery {c.mastery}% · Difficulty {c.difficulty}/5
                  {!c.hasQuestions && " · no questions yet"}
                </div>
                {c.prereqs.length > 0 && (
                  <div className="small prereqs">
                    Needs:{" "}
                    {c.prereqs.map((p) => (
                      <span key={p} className={c.blockedBy.includes(p) ? "tag blocked" : "tag"}>{nameOf(p)}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
