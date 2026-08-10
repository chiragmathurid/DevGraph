const API_URL = import.meta.env.VITE_API_URL;

export type Developer = { id: string; name: string; skills: string[] };
export type DeveloperDetail = {
  id: string;
  name: string;
  skills: { name: string; level: string }[];
  projects: string[];
  companies: string[];
};
export type NetworkEntry = { id: string; name: string; sharedSkills: string[]; strength: number };
export type RelatedSkill = { skill: string; developerCount: number };

async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return res.json();
}

export const getDevelopers = () => apiFetch<Developer[]>("/developers");
export const getDeveloper = (id: string) => apiFetch<DeveloperDetail>(`/developers/${id}`);
export const getDeveloperNetwork = (id: string) => apiFetch<NetworkEntry[]>(`/developers/${id}/network`);
export const getSkills = () => apiFetch<string[]>("/skills");
export const getRelatedSkills = (name: string) => apiFetch<RelatedSkill[]>(`/skills/${name}/related`);