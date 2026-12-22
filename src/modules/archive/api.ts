import axios from 'axios';
import api from '@/lib/api/axios';
import {
  ArchiveRecording,
  ArchiveAdminDashboard,
  ArchiveResponse,
  Contribution,
  ContributionStatus,
  CreateContributionInput,
  ModerateContributionInput,
  Locale,
  Lookups,
} from './types';

async function readArchive<T>(
  path: string,
  resource: string,
  params: object = {}
) {
  // The public edition is independent of the admin service during its outage.
  if (process.env.NEXT_PUBLIC_ARCHIVE_SOURCE !== 'remote') {
    return (
      await axios.get<T>('/api/recovery', { params: { ...params, resource } })
    ).data;
  }
  try {
    return (await api.get<T>(path, { params, timeout: 4000 })).data;
  } catch (error) {
    if (
      !axios.isAxiosError(error) ||
      (error.response && error.response.status < 500)
    )
      throw error;
    return (
      await axios.get<T>('/api/recovery', { params: { ...params, resource } })
    ).data;
  }
}

export const archiveApi = {
  adminDashboard: () =>
    api
      .get<ArchiveAdminDashboard>('/admin/archive/dashboard')
      .then(r => r.data),
  list: (params: Record<string, string | number | undefined>) =>
    readArchive<ArchiveResponse>('/archive/recordings', 'list', params),
  detail: (slug: string, locale: Locale) =>
    readArchive<ArchiveRecording>(`/archive/recordings/${slug}`, 'detail', {
      slug,
      locale,
    }),
  lookups: () => api.get<Lookups>('/archive/lookups').then(r => r.data),
  publicLookups: (locale: Locale) =>
    readArchive<Lookups>('/archive/lookups', 'lookups', { locale }),
  createLookup: (kind: string, data: object) =>
    api.post(`/admin/archive/lookups/${kind}`, data).then(r => r.data),
  updateLookup: (kind: string, id: string, data: object) =>
    api.patch(`/admin/archive/lookups/${kind}/${id}`, data).then(r => r.data),
  deleteLookup: (kind: string, id: string) =>
    api.delete(`/admin/archive/lookups/${kind}/${id}`).then(r => r.data),
  timeline: (locale: Locale) =>
    readArchive<import('./types').TimelineEra[]>(
      '/archive/timeline',
      'timeline',
      { locale }
    ),
  createContribution: (data: CreateContributionInput) =>
    api.post('/archive/contributions', data).then(r => r.data),
  adminList: (params: Record<string, string | number | undefined>) =>
    api
      .get<ArchiveResponse>('/admin/archive/recordings', { params })
      .then(r => r.data),
  save: (data: object, id?: string) =>
    id
      ? api.put(`/admin/archive/recordings/${id}`, data)
      : api.post('/admin/archive/recordings', data),
  remove: (id: string) => api.delete(`/admin/archive/recordings/${id}`),
  status: (id: string, status: 'DRAFT' | 'PUBLISHED') =>
    api.patch(`/admin/archive/recordings/${id}/status`, { status }),
  uploadAudio: (id: string, type: string, form: FormData) =>
    api.post(`/admin/archive/recordings/${id}/audio/${type}`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  uploadCover: (id: string, form: FormData) =>
    api.post(`/admin/archive/recordings/${id}/cover`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  adminContributions: (params: {
    search?: string;
    status?: ContributionStatus;
  }) =>
    api
      .get<Contribution[]>('/admin/archive/contributions', { params })
      .then(r => r.data),
  updateContribution: (id: string, data: ModerateContributionInput) =>
    api.patch(`/admin/archive/contributions/${id}`, data),
};
