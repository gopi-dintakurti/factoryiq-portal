// Three add-ons: delay alerts, table filters and a due date timeline

const DAY = 24 * 60 * 60 * 1000;

// Whole days from today to the due date (negative means overdue)
function daysLeft(date) {
  return Math.round((new Date(date + "T00:00") - new Date().setHours(0, 0, 0, 0)) / DAY);
}

export function DelayAlerts({ rows, onOpen }) {
  const late = rows.filter((r) => r.progress < 100 && (r.status === "Red" || (r.due_date && daysLeft(r.due_date) < 0)));
  if (!late.length) return null;
  return (
    <section className="panel" style={{ marginBottom: 18, borderColor: "var(--red)" }}>
      <h2>Delay alerts ({late.length})</h2>
      {late.map((r) => (
        <button key={r.id} className="alert" onClick={() => onOpen(r)}>
          <span className="pill Red">{r.due_date && daysLeft(r.due_date) < 0 ? "Overdue" : "Red"}</span>
          <span>{r.ref} {r.title}</span>
        </button>
      ))}
    </section>
  );
}

export function Filters({ rows, status, site, setStatus, setSite }) {
  const sites = [...new Set(rows.map((r) => r.site))];
  return (
    <div className="actions">
      <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">All statuses</option>
        <option>Green</option><option>Yellow</option><option>Red</option>
      </select>
      <select aria-label="Site" value={site} onChange={(e) => setSite(e.target.value)}>
        <option value="">All sites</option>
        {sites.map((s) => <option key={s}>{s}</option>)}
      </select>
    </div>
  );
}

// Each bar runs from today to the due date
export function Timeline({ rows }) {
  const dated = rows.filter((r) => r.due_date);
  const longest = Math.max(1, ...dated.map((r) => daysLeft(r.due_date)));
  return (
    <section style={{ marginBottom: 18 }}>
      <h2>Timeline to due date</h2>
      {dated.map((r) => {
        const days = daysLeft(r.due_date);
        return (
          <div key={r.id} className="health">
            <span>{r.ref}: {days < 0 ? `${-days} days overdue` : `${days} days left`}, {r.progress}% done</span>
            <div className="bar">
              <i className={r.status} style={{ flex: "none", width: days < 0 ? "100%" : `${Math.max(2, (days / longest) * 100)}%` }} />
            </div>
          </div>
        );
      })}
    </section>
  );
}
