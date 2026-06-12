// Thin wrapper around the backend API. Uses relative URLs so the Vite dev
// proxy (or a same-origin deployment) forwards them to FastAPI.

export async function getHealth() {
  try {
    const res = await fetch("/api/health");
    if (!res.ok) return { status: "offline" };
    return await res.json();
  } catch {
    return { status: "offline" };
  }
}

export async function classifyImage(file) {
  const form = new FormData();
  form.append("file", file);

  let res;
  try {
    res = await fetch("/api/classify", { method: "POST", body: form });
  } catch {
    throw new Error(
      "Could not reach the inference server. Is the backend running on port 8000?"
    );
  }

  if (!res.ok) {
    let detail = `Request failed (${res.status}).`;
    try {
      const body = await res.json();
      if (body.detail) detail = body.detail;
    } catch {
      /* ignore parse errors */
    }
    throw new Error(detail);
  }

  return res.json();
}
