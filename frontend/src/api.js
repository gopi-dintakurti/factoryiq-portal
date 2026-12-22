// One small helper for every call to the backend
export async function api(path, { method = "GET", body } = {}) {
  const session = JSON.parse(localStorage.getItem("session") || "null");
  const res = await fetch("/api" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(session && { Authorization: "Bearer " + session.token }),
    },
    body: body && JSON.stringify(body),
  });
  if (res.status === 401) {
    localStorage.removeItem("session");
    location.reload();
  }
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail?.toString() || "Something went wrong");
  return res.json();
}
