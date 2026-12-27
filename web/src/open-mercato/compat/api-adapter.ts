/*
 * Translates Open Mercato CRM page data operations directly onto GoHyperLevel's
 * real PostgreSQL 16 + Better Auth + Treg REST endpoints (zero second backend).
 */
import { api } from '../../api';

export interface OmPipelineStage {
  id: string;
  name: string;
}

export interface OmPipeline {
  id: string;
  name: string;
  stages: OmPipelineStage[];
  open_count?: number;
}

export interface OmDeal {
  id: string;
  name: string;
  pipeline_id: string;
  stage_id: string;
  contact_id: string;
  value: number;
  status: 'open' | 'won' | 'lost' | 'abandoned' | string;
  probability?: number;
  expected_close?: string;
  created_at?: string;
  updated_at?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  contact_company?: string;
}

export interface OmTask {
  id: string;
  contact_id?: string | null;
  title: string;
  description?: string | null;
  due_at?: string | null;
  done: number | boolean;
  created_at?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
}

export const omApi = {
  getPipelines: () => api.get<OmPipeline[]>('/api/pipelines'),
  getDeals: (status = 'all') => api.get<OmDeal[]>(`/api/opportunities?status=${encodeURIComponent(status)}`),
  createDeal: (body: Record<string, any>) => api.post<OmDeal>('/api/opportunities', body),
  updateDeal: (id: string, patch: Record<string, any>) => api.patch<OmDeal>(`/api/opportunities/${encodeURIComponent(id)}`, patch),
  deleteDeal: (id: string) => api.del(`/api/opportunities/${encodeURIComponent(id)}`),

  getTasks: (status = 'all') => api.get<OmTask[]>(`/api/tasks?status=${encodeURIComponent(status)}`),
  createTask: (body: Record<string, any>) => api.post<OmTask>('/api/tasks', body),
  updateTask: (id: string, patch: Record<string, any>) => api.patch<OmTask>(`/api/tasks/${encodeURIComponent(id)}`, patch),
  deleteTask: (id: string) => api.del(`/api/tasks/${encodeURIComponent(id)}`),

  getCompanies: (limit = 200) => api.get<any>(`/api/companies?limit=${limit}`),
  createCompany: (body: Record<string, any>) => api.post<any>('/api/companies', body),
  updateCompany: (id: string, patch: Record<string, any>) => api.patch<any>(`/api/companies/${encodeURIComponent(id)}`, patch),
  deleteCompany: (id: string) => api.del(`/api/companies/${encodeURIComponent(id)}`),
  getCompany: (id: string) => api.get<any>(`/api/companies/${encodeURIComponent(id)}`),
  getCompanyNotes: (id: string) => api.get<any[]>(`/api/companies/${encodeURIComponent(id)}/notes`),
  addCompanyNote: (id: string, body: string) => api.post(`/api/companies/${encodeURIComponent(id)}/notes`, { body }),

  getContacts: (limit = 200) => api.get<any>(`/api/contacts?limit=${limit}`),
  createContact: (body: Record<string, any>) => api.post<any>('/api/contacts', body),
  updateContact: (id: string, patch: Record<string, any>) => api.patch<any>(`/api/contacts/${encodeURIComponent(id)}`, patch),
  deleteContact: (id: string) => api.del(`/api/contacts/${encodeURIComponent(id)}`),
  getContact: (id: string) => api.get<any>(`/api/contacts/${encodeURIComponent(id)}`),
  getContactNotes: (id: string) => api.get<any[]>(`/api/contacts/${encodeURIComponent(id)}/notes`),
  addContactNote: (id: string, body: string) => api.post(`/api/contacts/${encodeURIComponent(id)}/notes`, { body }),

  getSmartLists: () => api.get<any[]>('/api/smart-lists'),
  createSmartList: (body: Record<string, any>) => api.post<any>('/api/smart-lists', body),
  deleteSmartList: (id: string) => api.del(`/api/smart-lists/${encodeURIComponent(id)}`),
  getSmartListContacts: (id: string, limit = 50) => api.get<any>(`/api/smart-lists/${encodeURIComponent(id)}/contacts?limit=${limit}`),

  gtmSearch: (body: Record<string, any>) => api.post<any>('/api/gtm/search', body),
  gtmEnrich: (body: Record<string, any>) => api.post<any>('/api/gtm/enrich', body),
  gtmSave: (body: Record<string, any>) => api.post<any>('/api/gtm/save', body),
  gtmBulkSave: (body: Record<string, any>) => api.post<any>('/api/gtm/bulk-save', body),
  gtmStatus: () => api.get<any>('/api/gtm/status'),
};
