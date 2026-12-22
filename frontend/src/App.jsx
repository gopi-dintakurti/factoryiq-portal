import { useEffect, useState } from "react";
import { api } from "./api";
import RoleSelect from "./RoleSelect";
import Overview from "./Overview";
import Drawer from "./Drawer";
import { DelayAlerts, Filters, Timeline } from "./Extras";

const TITLES = {
  programs: "Program tracking",
  production: "Production",
  quality: "Quality and compliance",
  supply: "Supply chain",
  aftersales: "After-sales",
  documents: "Documents",
};

// Download the table on screen as a CSV file
function exportCsv(rows) {
  const cols = ["ref", "item_type", "title", "customer", "site", "owner", "status", "progress", "due_date", "note"];
  const clean = (v) => `"${String(v ?? "").replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
  const text = [cols.join(","), ...rows.map((r) => cols.map((c) => clean(r[c])).join(","))].join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  link.download = "factoryiq.csv";
  link.click();
}

export default function App() {
  const [session, setSession] = useState(() => JSON.parse(localStorage.getItem("session") || "null"));
  const [page, setPage] = useState("overview");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(null);
  const [status, setStatus] = useState("");
  const [site, setSite] = useState("");

  const load = () => api("/records?q=" + encodeURIComponent(search)).then(setRows).catch(console.error);
  useEffect(() => { if (session) load(); }, [session, search]);

  if (!session) {
    return <RoleSelect onLogin={(s) => { localStorage.setItem("session", JSON.stringify(s)); setSession(s); }} />;
  }

  const { role } = session;
  const titles = Object.fromEntries(Object.entries(TITLES).filter(([k]) => role.see.includes(k)));
  const inPage = rows.filter((r) => r.module === page);
  const shown = inPage.filter((r) => (!status || r.status === status) && (!site || r.site === site));
  const logout = () => { localStorage.removeItem("session"); setSession(null); setPage("overview"); setRows([]); setOpen(null); };

  return (
    <div className="shell">
      <nav>
        <div className="brand">FactoryIQ</div>
        {[["overview", "Overview"], ...Object.entries(titles)].map(([key, title]) => (
          <button key={key} className={page === key ? "active" : ""} onClick={() => { setPage(key); setStatus(""); setSite(""); }}>{title}</button>
        ))}
        <div className="who">{role.group}<br /><strong>{role.name}</strong></div>
        <button onClick={logout}>Switch role</button>
      </nav>

      <main className="content">
        <header>
          <h1>{titles[page] || "Overview"}</h1>
          <input placeholder="Search reference, title, owner" value={search} onChange={(e) => setSearch(e.target.value)} />
        </header>

        {page === "overview" ? (
          <>
            <DelayAlerts rows={rows} onOpen={setOpen} />
            <Overview rows={rows} titles={titles} onOpen={setOpen} />
          </>
        ) : (
          <section className="panel">
            <div className="actions">
              {role.edit.includes(page) && <button className="primary" onClick={() => setOpen({ module: page })}>Add record</button>}
              <button className="ghost" onClick={() => exportCsv(shown)}>Export CSV</button>
            </div>
            <Filters rows={inPage} status={status} site={site} setStatus={setStatus} setSite={setSite} />
            {page === "programs" && <Timeline rows={shown} />}
            <div className="scroll">
              <table>
                <thead><tr><th>Reference</th><th>Title</th><th>Owner / site</th><th>Status</th><th>Progress</th><th>Due</th></tr></thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.id} onClick={() => setOpen(r)}>
                      <td><button className="link">{r.ref}</button><small>{r.item_type}</small></td>
                      <td>{r.title}<small>{r.customer}</small></td>
                      <td>{r.owner}<small>{r.site}</small></td>
                      <td><span className={"pill " + r.status}>{r.status}</span></td>
                      <td><progress max="100" value={r.progress} /> {r.progress}%</td>
                      <td>{r.due_date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {shown.length === 0 && <p>No records found. Clear the search or add one.</p>}
          </section>
        )}
      </main>

      {open && <Drawer key={open.id || "new"} record={open} canEdit={role.edit.includes(open.module)}
        onClose={() => setOpen(null)} onSaved={() => { setOpen(null); load(); }} />}
    </div>
  );
}
