import { useEffect, useState } from "react";
import { api } from "./api";

export default function RoleSelect({ onLogin }) {
  const [roles, setRoles] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/roles").then(setRoles).catch(() => setError("Cannot reach the server. Is the backend running?"));
  }, []);

  const choose = async (id) => onLogin(await api("/login", { method: "POST", body: { role_id: id } }));

  return (
    <main className="welcome">
      <div className="stripe" />
      <h1>Nexgile FactoryIQ</h1>
      <p>From first prototype to after-sales, in one place. Choose your role to begin.</p>
      {error && <p className="error">{error}</p>}
      <div className="sides">
        {["Customer", "Internal"].map((group) => (
          <section key={group} className={group}>
            <h2>{group} team</h2>
            {roles.filter((r) => r.group === group).map((r) => (
              <button key={r.id} className="role" onClick={() => choose(r.id)}>
                <strong>{r.name}</strong>
                <span>{r.see.length} sections</span>
              </button>
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}
