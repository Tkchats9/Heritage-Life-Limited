import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ConfirmDialogModule],
  template: `
    <p-confirmdialog />
    <div class="admin-bar">
      <div class="container d-flex flex-wrap gap-2 align-items-center justify-content-between py-2">
        <nav class="d-flex flex-wrap gap-1" aria-label="Admin">
          <a routerLink="plans" routerLinkActive="active" class="tab"><i class="pi pi-file me-1"></i>Plans</a>
          <a routerLink="providers" routerLinkActive="active" class="tab"><i class="pi pi-building me-1"></i>Providers</a>
          <a routerLink="users" routerLinkActive="active" class="tab"><i class="pi pi-users me-1"></i>Users</a>
          <a routerLink="settings" routerLinkActive="active" class="tab"><i class="pi pi-cog me-1"></i>Platform details</a>
        </nav>
      </div>
    </div>
    <div class="container py-4"><router-outlet /></div>
  `,
  styles: `
    .admin-bar { background: #fff; border-bottom: 1px solid var(--heritage-border); }
    .tab { text-decoration: none; color: var(--heritage-muted); padding: .45rem .8rem; border-radius: .5rem; font-weight: 500; }
    .tab.active, .tab:hover { background: #e3efed; color: var(--heritage-ink); }
  `,
})
export class AdminShell {}
