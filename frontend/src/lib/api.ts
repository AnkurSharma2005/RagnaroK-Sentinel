const API_BASE = "http://localhost:8000/api";

export async function fetchStats() {
  const res = await fetch(`${API_BASE}/stats`, { cache: 'no-store' });
  if (!res.ok) throw new Error("Failed to fetch stats");
  return res.json();
}

export async function fetchCirculars() {
  const res = await fetch(`${API_BASE}/circulars`, { cache: 'no-store' });
  if (!res.ok) throw new Error("Failed to fetch circulars");
  return res.json();
}

export async function fetchDepartments() {
  const res = await fetch(`${API_BASE}/departments`, { cache: 'no-store' });
  if (!res.ok) throw new Error("Failed to fetch departments");
  return res.json();
}

export async function submitEvidence(mapId: number, payload: any) {
  const res = await fetch(`${API_BASE}/maps/${mapId}/submit-evidence`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error("Failed to submit evidence");
  return res.json();
}
