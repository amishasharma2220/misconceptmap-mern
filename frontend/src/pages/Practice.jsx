import { useCallback, useEffect, useState } from "react";
import { learnApi } from "../api/services";
import { errorMessage } from "../api/client";
import Alert from "../components/Alert";
import Markdown from "../components/Markdown";
import ProgressBar from "../components/ProgressBar";
import SubjectPicker from "../components/SubjectPicker";
import { useSubject } from "../hooks/useSubject";

const REASONS = {
  misconception: "Chosen because you showed a misconception in this concept recently.",
  weakest: "Chosen from your weakest unlocked concept.",
  review: "Everything unlocked is mastered, so this is review.",
};

const TYPE_HINT = {
  MCQ: "Choose one option.",
  MSQ: "Choose all correct options. No partial marks.",
  NAT: "Type a number.",
};

export default function Practice() {
  const [subject, setSubject] = useSubject();
  const [current, setCurrent] = useState(null); // { question, concept, reason }
  const [selected, setSelected] = useState([]);
  const [value, setValue] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadNext = useCallback(
    async (skip) => {
      setBusy(true);
      setError("");
      try {
        const data = await learnApi.next(subject, skip);
        setCurrent(data);
        setSelected([]);
        setValue("");
        setResult(null);
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setBusy(false);
      }
    },
    [subject]
  );

  useEffect(() => {
    loadNext();
  }, [loadNext]);

  const q = current?.question;

  const toggle = (i) => {
    if (result) return;
    if (q.type === "MCQ") setSelected([i]);
    else setSelected(selected.includes(i) ? selected.filter((x) => x !== i) : [...selected, i]);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (q.type === "NAT" && (value.trim() === "" || Number.isNaN(Number(value)))) {
      return setError("Enter a number");
    }
    if (q.type !== "NAT" && selected.length === 0) return setError("Select an option");
    setError("");
    setBusy(true);
    try {
      const body = q.type === "NAT" ? { questionKey: q.key, value: Number(value) } : { questionKey: q.key, selected };
      setResult(await learnApi.answer(body));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const optionClass = (i) => {
    if (!result) return selected.includes(i) ? "option chosen" : "option";
    if (result.correctOptions.includes(i)) return "option right";
    if (selected.includes(i)) return "option wrong";
    return "option faded";
  };

  return (
    <>
      <h1>Practice</h1>
      <SubjectPicker value={subject} onChange={setSubject} />
      <Alert message={error} />

      {!q && busy && <p className="muted">Finding your next question...</p>}

      {q && (
        <div className="practice">
          <div className="card">
            <div className="row-between">
              <div>
                <span className="pill">{current.concept.name}</span>
                <span className="pill light">{q.type}</span>
                <span className="pill light">Difficulty {q.difficulty}/5</span>
              </div>
              <span className="muted small">Mastery {current.concept.mastery}%</span>
            </div>
            <p className="muted small">{REASONS[current.reason]}</p>

            <Markdown>{q.stem}</Markdown>
            <p className="muted small">{TYPE_HINT[q.type]}</p>

            <form onSubmit={submit}>
              {q.type === "NAT" ? (
                <input
                  type="number"
                  step="any"
                  className="nat"
                  value={value}
                  disabled={Boolean(result)}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="Your answer"
                />
              ) : (
                <ul className="options">
                  {q.options.map((o, i) => (
                    <li key={i}>
                      <button type="button" className={optionClass(i)} onClick={() => toggle(i)} disabled={Boolean(result)}>
                        <span className="letter">{String.fromCharCode(65 + i)}</span>
                        <Markdown inline>{o.text}</Markdown>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {!result && (
                <div className="actions">
                  <button className="btn" disabled={busy}>{busy ? "Checking..." : "Submit"}</button>
                  <button type="button" className="link" onClick={() => loadNext(q.key)} disabled={busy}>Skip</button>
                </div>
              )}
            </form>
          </div>

          {result && (
            <div className="card feedback">
              <h2 className={result.correct ? "ok" : "danger"}>{result.correct ? "Correct" : "Not quite"}</h2>
              {result.answerRange && (
                <p>Accepted answer: {result.answerRange[0] === result.answerRange[1] ? result.answerRange[0] : `${result.answerRange[0]} to ${result.answerRange[1]}`}</p>
              )}

              {result.misconceptions.map((m) => (
                <div key={m.slug} className="misconception">
                  <span className="small muted">Your answer matches a common misconception</span>
                  <h3>{m.title}</h3>
                  <Markdown>{m.explanation}</Markdown>
                </div>
              ))}

              {result.explanation && (
                <>
                  <h3>Explanation</h3>
                  <Markdown>{result.explanation}</Markdown>
                </>
              )}

              <div className="mastery-change">
                <span className="small muted">
                  {current.concept.name}: {result.mastery.before}% to {result.mastery.after}%
                </span>
                <ProgressBar value={result.mastery.after} />
              </div>
              <button className="btn" onClick={() => loadNext()} disabled={busy}>Next question</button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
