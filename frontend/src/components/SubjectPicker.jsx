import { useEffect, useState } from "react";
import { learnApi } from "../api/services";

// Remembers the last chosen subject so Practice and Concept Map stay in sync
export function useSubject() {
  const [subject, setSubjectState] = useState(() => localStorage.getItem("subject") || "DBMS");
  const setSubject = (code) => {
    localStorage.setItem("subject", code);
    setSubjectState(code);
  };
  return [subject, setSubject];
}

export default function SubjectPicker({ value, onChange }) {
  const [subjects, setSubjects] = useState([]);
  useEffect(() => {
    learnApi.subjects().then(setSubjects).catch(() => {});
  }, []);
  return (
    <div className="tabs">
      {subjects.map((s) => (
        <button key={s.code} className={s.code === value ? "tab active" : "tab"} onClick={() => onChange(s.code)}>
          {s.name}
        </button>
      ))}
    </div>
  );
}
