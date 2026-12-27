import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import {
  AdminPlan, AppUser, Options, PlanDetail, PlatformContact, Provider, SearchCriteria, SearchResult,
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private options$?: Observable<Options>;

  options(): Observable<Options> {
    return (this.options$ ??= this.http.get<Options>('/api/options/').pipe(shareReplay(1)));
  }

  // ---- public
  searchPlans(criteria: SearchCriteria): Observable<SearchResult> {
    let params = new HttpParams();
    for (const [k, v] of Object.entries(criteria)) {
      if (v !== null && v !== undefined && v !== '') params = params.set(k, String(v));
    }
    return this.http.get<SearchResult>('/api/plans/', { params });
  }

  plan(id: number): Observable<PlanDetail> {
    return this.http.get<PlanDetail>(`/api/plans/${id}/`);
  }

  contact(): Observable<PlatformContact> {
    return this.http.get<PlatformContact>('/api/contact/');
  }

  // ---- admin: platform details
  platformSettings(): Observable<PlatformContact> {
    return this.http.get<PlatformContact>('/api/admin/settings/');
  }
  savePlatformSettings(s: PlatformContact): Observable<PlatformContact> {
    return this.http.put<PlatformContact>('/api/admin/settings/', s);
  }

  // ---- admin: users
  users(): Observable<AppUser[]> {
    return this.http.get<AppUser[]>('/api/admin/users/');
  }
  saveUser(u: AppUser): Observable<AppUser> {
    const body: Partial<AppUser> = { ...u };
    if (!body.password) delete body.password;
    return u.id
      ? this.http.patch<AppUser>(`/api/admin/users/${u.id}/`, body)
      : this.http.post<AppUser>('/api/admin/users/', body);
  }
  deleteUser(id: number) {
    return this.http.delete(`/api/admin/users/${id}/`);
  }

  // ---- admin: providers
  providers(): Observable<Provider[]> {
    return this.http.get<Provider[]>('/api/admin/providers/');
  }
  provider(id: number): Observable<Provider> {
    return this.http.get<Provider>(`/api/admin/providers/${id}/`);
  }
  saveProvider(p: Provider, logo: File | null, removeLogo: boolean): Observable<Provider> {
    const form = new FormData();
    for (const k of ['name', 'provider_type'] as const) {
      form.append(k, p[k] ?? '');
    }
    if (logo) form.append('logo', logo);
    if (removeLogo) form.append('remove_logo', 'true');
    return p.id
      ? this.http.patch<Provider>(`/api/admin/providers/${p.id}/`, form)
      : this.http.post<Provider>('/api/admin/providers/', form);
  }
  deleteProvider(id: number) {
    return this.http.delete(`/api/admin/providers/${id}/`);
  }

  // ---- admin: plans
  adminPlans(providerId?: number): Observable<AdminPlan[]> {
    const params = providerId ? new HttpParams().set('provider', providerId) : undefined;
    return this.http.get<AdminPlan[]>('/api/admin/plans/', { params });
  }
  adminPlan(id: number): Observable<AdminPlan> {
    return this.http.get<AdminPlan>(`/api/admin/plans/${id}/`);
  }
  savePlan(plan: AdminPlan): Observable<AdminPlan> {
    return plan.id
      ? this.http.put<AdminPlan>(`/api/admin/plans/${plan.id}/`, plan)
      : this.http.post<AdminPlan>('/api/admin/plans/', plan);
  }
  togglePlan(id: number): Observable<AdminPlan> {
    return this.http.post<AdminPlan>(`/api/admin/plans/${id}/toggle_active/`, {});
  }
  deletePlan(id: number) {
    return this.http.delete(`/api/admin/plans/${id}/`);
  }
}

// flatten DRF errors into one string
export function errorMessage(err: any): string {
  const e = err?.error;
  if (!e || typeof e === 'string' || err?.status === 0 || err?.status >= 500) {
    return 'We could not load information from the data source. Please try again in a moment.';
  }
  if (e.detail) return e.detail;
  return Object.entries(e)
    .map(([field, msgs]) => `${field.replace(/_/g, ' ')}: ${([] as unknown[]).concat(msgs).join(' ')}`)
    .join(' · ');
}
