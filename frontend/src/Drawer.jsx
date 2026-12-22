import { useEffect, useState } from "react";
import { api } from "./api";
import Attachments from "./Attachments";

// Side panel: update an existing record, or add a new one
export default function Drawer({ record, canEdit, onClose, onSaved }) {
  const isNew = !record.id;
  const [form, setForm] = useState({ status: "Green", progress: 0, note: "", ...record });
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");

  const loadHistory = () => api(`/records/${record.id}/history`).then(setHistory).catch((e) => setError(e.message));
  useEffect(() => { if (!isNew) loadHistory(); }, [record.id]);

  const field = (name, label, type = "text") => (
    <label>{label}
      <input type={type} value={form[name] ?? ""} onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
    </label>
  );

  const save = async () => {
    try {
      const body = { ...form, progress: Number(form.progress) };
      await api(isNew ? "/records" : `/records/${record.id}`, { method: isNew ? "POST" : "PATCH", body });
      onSaved();
    } catch (e) {
      setError(isNew ? "Fill in type, reference and title, with progress from 0 to 100." : e.message);
    }
  };

  return (
    <aside className="drawer">
      <button className="ghost" onClick={onClose}>Close</button>
      <h2>{isNew ? "Add record" : `${record.ref} ${record.title}`}</h2>
      {isNew && <>{field("item_type", "Type")}{field("ref", "Reference")}{field("title", "Title")}{field("owner", "Owner")}{field("due_date", "Due date", "date")}</>}
      {canEdit ? (
        <>
          <label>Status
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option>Green</option><option>Yellow</option><option>Red</option>
            </select>
          </label>
          {field("progress", "Progress (%)", "number")}
          {field("note", "Note")}
          <button className="primary" onClick={save}>Save record</button>
        </>
      ) : <p>{record.note}<br />Your role can view this record but not change it.</p>}
      {error && <p className="error">{error}</p>}
      {!isNew && <Attachments record={record} canEdit={canEdit} onComment={loadHistory} />}
      {history.length > 0 && <h3>History</h3>}
      {history.map((h) => (
        <p key={h.id} className="history"><span className={"pill " + h.status}>{h.status}</span> {h.note} <small>{h.changed_by}, {h.changed_at} UTC</small></p>
      ))}
    </aside>
  );
}
