import { Routes } from '@angular/router';
import { adminGuard, guestGuard } from './core/auth.service';

export const routes: Routes = [
  { path: 'login', canActivate: [guestGuard], loadComponent: () => import('./pages/admin/login').then((m) => m.Login), title: 'Sign in' },
  { path: 'admin/login', redirectTo: 'login' },
  { path: '', loadComponent: () => import('./pages/home/home').then((m) => m.Home), title: 'Compare life insurance' },
  { path: 'plans/:id', loadComponent: () => import('./pages/plan-detail/plan-detail').then((m) => m.PlanDetailPage), title: 'Plan details' },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./pages/admin/admin-shell').then((m) => m.AdminShell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'plans' },
      { path: 'plans', loadComponent: () => import('./pages/admin/plan-list').then((m) => m.PlanList), title: 'Admin · Plans' },
      { path: 'plans/new', loadComponent: () => import('./pages/admin/plan-form').then((m) => m.PlanForm), title: 'Admin · New plan' },
      { path: 'plans/:id', loadComponent: () => import('./pages/admin/plan-form').then((m) => m.PlanForm), title: 'Admin · Edit plan' },
      { path: 'users', loadComponent: () => import('./pages/admin/users').then((m) => m.Users), title: 'Admin · Users' },
      { path: 'settings', loadComponent: () => import('./pages/admin/platform-settings').then((m) => m.PlatformSettingsPage), title: 'Admin · Platform details' },
      { path: 'providers', loadComponent: () => import('./pages/admin/provider-list').then((m) => m.ProviderList), title: 'Admin · Providers' },
      { path: 'providers/new', loadComponent: () => import('./pages/admin/provider-form').then((m) => m.ProviderForm), title: 'Admin · New provider' },
      { path: 'providers/:id', loadComponent: () => import('./pages/admin/provider-form').then((m) => m.ProviderForm), title: 'Admin · Edit provider' },
    ],
  },
  { path: '**', redirectTo: '' },
];
