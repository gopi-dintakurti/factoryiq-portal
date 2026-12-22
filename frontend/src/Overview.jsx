export default function Overview({ rows, titles, onOpen }) {
  const count = (status) => rows.filter((r) => r.status === status).length;
  const attention = rows.filter((r) => r.status !== "Green");

  return (
    <>
      <div className="kpis">
        <div className="kpi hero"><b>{rows.length ? Math.round((count("Green") / rows.length) * 100) : 0}%</b>on track</div>
        <div className="kpi"><b>{rows.length}</b>open items</div>
        <div className="kpi"><b>{count("Yellow")}</b>at risk</div>
        <div className="kpi"><b>{count("Red")}</b>delayed or failing</div>
      </div>

      <div className="columns">
        <section className="panel">
          <h2>Health by section</h2>
          {Object.entries(titles).map(([key, title]) => (
            <div key={key} className="health">
              <span>{title}</span>
              <div className="bar">
                {rows.filter((r) => r.module === key).map((r) => <i key={r.id} className={r.status} title={r.ref} />)}
              </div>
            </div>
          ))}
        </section>

        <section className="panel">
          <h2>Needs your attention</h2>
          {attention.length === 0 && <p>Everything is on track.</p>}
          {attention.map((r) => (
            <button key={r.id} className="alert" onClick={() => onOpen(r)}>
              <span className={"pill " + r.status}>{r.status}</span>
              <span><strong>{r.ref} {r.title}</strong><br />{r.note}</span>
            </button>
          ))}
        </section>
      </div>
    </>
  );
}
