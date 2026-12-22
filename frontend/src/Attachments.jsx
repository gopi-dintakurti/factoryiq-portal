import { useEffect, useState } from "react";
import { api } from "./api";

// Files and comments for one record
export default function Attachments({ record, canEdit, onComment }) {
  const [files, setFiles] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const path = `/records/${record.id}`;
  const auth = () => ({ Authorization: "Bearer " + JSON.parse(localStorage.getItem("session")).token });
  const load = () => api(path + "/files").then(setFiles).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const upload = async (file) => {
    if (!file) return;
    const res = await fetch(`/api${path}/files?name=${encodeURIComponent(file.name)}`, { method: "POST", headers: auth(), body: file });
    setError(res.ok ? "" : "Upload failed. Files must be 5 MB or smaller.");
    load();
  };

  const download = async (f) => {
    const res = await fetch(`/api${path}/files/${f.id}`, { headers: auth() });
    if (!res.ok) return setError("Download failed. Try again.");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await res.blob());
    link.download = f.name;
    link.click();
  };

  const post = async () => {
    if (!text.trim()) return;
    await api(path + "/comments", { method: "POST", body: { text } });
    setText("");
    onComment();
  };

  return (
    <>
      <h3>Files</h3>
      {files.map((f) => <p key={f.id}><button className="link" onClick={() => download(f)}>{f.name}</button></p>)}
      {canEdit && <input type="file" aria-label="Upload a file" onChange={(e) => upload(e.target.files[0])} />}
      {error && <p className="error">{error}</p>}
      <h3>Add a comment</h3>
      <input aria-label="Comment" value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} />
      <p><button className="ghost" onClick={post}>Post comment</button></p>
    </>
  );
}
