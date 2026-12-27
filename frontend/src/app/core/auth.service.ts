import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';

const KEY = 'heritage_admin';

interface Session { token: string; username: string; is_admin: boolean; }

// token is kept in sessionStorage (per tab)
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private session = signal<Session | null>(this.load());

  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly username = computed(() => this.session()?.username ?? '');
  readonly isAdmin = computed(() => !!this.session()?.is_admin);
  get token() { return this.session()?.token ?? null; }

  login(username: string, password: string) {
    return this.http.post<Session>('/api/auth/login/', { username, password }).pipe(
      tap((s) => {
        this.session.set(s);
        try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch {}
      }),
    );
  }

  logout() {
    this.http.post('/api/auth/logout/', {}).subscribe({ error: () => {} });
    this.clear();
    this.router.navigate(['/']);
  }

  clear() {
    this.session.set(null);
    try { sessionStorage.removeItem(KEY); } catch {}
  }

  private load(): Session | null {
    try { return JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); } catch { return null; }
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token;
  const isApi = req.url.startsWith('/api/');
  const sent = token && isApi ? req.clone({ setHeaders: { Authorization: `Token ${token}` } }) : req;
  return next(sent).pipe(
    catchError((err) => {
      if (err?.status === 401 && isApi && !req.url.startsWith('/api/auth/login')) {
        auth.clear();
        if (req.url.startsWith('/api/admin/') || req.url.startsWith('/api/auth/')) {
          router.navigate(['/login'], { queryParams: { expired: 1, next: router.url } });
        } else if (token) {
          return next(req); // old token on a public page, retry without it
        }
      }
      return throwError(() => err);
    }),
  );
};

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  return auth.isLoggedIn()
    ? true
    : inject(Router).createUrlTree(['/login'], { queryParams: state.url === '/' ? {} : { next: state.url } });
};

export const adminGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  if (!auth.isLoggedIn()) return authGuard(route, state);
  return auth.isAdmin() ? true : inject(Router).createUrlTree(['/']);
};

// already signed in, skip the login page
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() ? inject(Router).createUrlTree(['/']) : true;
};
