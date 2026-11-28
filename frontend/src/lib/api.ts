import api from './api-client';
import type { AuditLog, Circular, DashboardStats, ReadinessEntry } from './types';

export async function fetchStats(): Promise<DashboardStats> {
  const res = await api.get('/api/stats');
  return res.data;
}

export async function fetchCirculars(): Promise<Circular[]> {
  const res = await api.get('/api/circulars');
  return res.data;
}

export async function fetchDepartments(): Promise<Record<string, unknown>> {
  const res = await api.get('/api/departments');
  return res.data;
}

export async function submitEvidence(
  mapId: number,
  actionTaken: string,
  sqlQuery?: string,
  file?: File | null
) {
  const formData = new FormData();
  formData.append('action_taken', actionTaken);
  if (sqlQuery) {
    formData.append('sql_query', sqlQuery);
  }
  if (file) {
    formData.append('file', file);
  }
  const res = await api.post(`/api/maps/${mapId}/submit-evidence`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return res.data;
}

export async function fetchAuditLogs(): Promise<AuditLog[]> {
  const res = await api.get('/api/audit-logs');
  return res.data;
}

export async function uploadDocument(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post('/api/pdf/parse', formData);
  return res.data;
}

export async function fetchReadiness(): Promise<ReadinessEntry[]> {
  const res = await api.get('/api/readiness');
  return res.data;
}

export async function recomputeReadiness() {
  const res = await api.post('/api/readiness/recompute');
  return res.data;
}

export async function uploadEvidence(mapId: number, file: File) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post(`/api/maps/${mapId}/upload-evidence`, formData);
  return res.data;
}
