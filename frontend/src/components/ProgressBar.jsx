export default function ProgressBar({ value }) {
  const width = Math.max(0, Math.min(100, value));
  return (
    <div className="bar" aria-label={`${value}%`}>
      <div className="bar-fill" style={{ width: `${width}%` }} />
    </div>
  );
}
