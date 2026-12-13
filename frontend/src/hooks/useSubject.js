import { useEffect, useState } from "react";

// Remembers the last chosen subject so Practice and Concept Map stay in sync
export function useSubject() {
  const [subject, setSubjectState] = useState(() => localStorage.getItem("subject") || "DBMS");
  const setSubject = (code) => {
    localStorage.setItem("subject", code);
    setSubjectState(code);
  };
  return [subject, setSubject];
}