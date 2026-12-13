import { useEffect, useState } from "react";
import { learnApi } from "../api/services";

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
