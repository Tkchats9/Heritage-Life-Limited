import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { ApiService, errorMessage } from '../../core/api.service';
import { Provider } from '../../core/models';
import { ProviderLogo } from '../../shared/provider-logo';

@Component({
  selector: 'app-provider-list',
  imports: [RouterLink, ButtonModule, MessageModule, TableModule, TooltipModule, ProviderLogo],
  template: `
    <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
      <h1 class="h3 page-title mb-0">Providers</h1>
      <a pButton routerLink="new" label="Add provider" icon="pi pi-plus"></a>
    </div>
    @if (error()) { <p-message severity="error" [text]="error()" styleClass="mb-3" /> }
    <p-table [value]="providers()" [loading]="loading()" [tableStyle]="{ 'min-width': '50rem' }" styleClass="p-datatable-sm">
      <ng-template #header>
        <tr><th>Provider</th><th>Type</th><th class="text-center">Plans</th><th class="text-end">Actions</th></tr>
      </ng-template>
      <ng-template #body let-p>
        <tr>
          <td>
            <div class="d-flex align-items-center gap-2">
              <app-provider-logo [name]="p.name" [logo]="p.logo" [size]="36" />
              <a [routerLink]="[p.id]" class="fw-semibold text-decoration-none">{{ p.name }}</a>
            </div>
          </td>
          <td>{{ p.provider_type_label }}</td>
          <td class="text-center">
            <a [routerLink]="['/admin/plans/new']" [queryParams]="{ provider: p.id }" pTooltip="Add a plan for this provider"
               class="text-decoration-none">{{ p.plan_count }} <i class="pi pi-plus-circle small"></i></a>
          </td>
          <td class="text-end text-nowrap">
            <a pButton [routerLink]="[p.id]" icon="pi pi-pencil" [text]="true" [rounded]="true" aria-label="Edit"></a>
            <p-button icon="pi pi-trash" severity="danger" [text]="true" [rounded]="true" ariaLabel="Delete" (onClick)="remove(p)" />
          </td>
        </tr>
      </ng-template>
      <ng-template #emptymessage><tr><td colspan="4" class="text-center muted py-4">No providers yet.</td></tr></ng-template>
    </p-table>
  `,
})
export class ProviderList {
  private api = inject(ApiService);
  private confirm = inject(ConfirmationService);
  private toast = inject(MessageService);
  providers = signal<Provider[]>([]);
  loading = signal(true);
  error = signal('');

  constructor() {
    this.api.providers().subscribe({
      next: (p) => { this.providers.set(p); this.loading.set(false); },
      error: (e) => { this.error.set(errorMessage(e)); this.loading.set(false); },
    });
  }

  remove(p: Provider) {
    if (p.plan_count) {
      this.toast.add({
        severity: 'warn', summary: 'Provider still has plans',
        detail: `Delete or move ${p.name}'s ${p.plan_count} plan(s) first, or set them to inactive.`, life: 5000,
      });
      return;
    }
    this.confirm.confirm({
      header: 'Delete provider?',
      message: `Delete "${p.name}" permanently?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete', rejectLabel: 'Cancel',
      acceptButtonProps: { severity: 'danger' }, rejectButtonProps: { text: true, severity: 'secondary' },
      accept: () => this.api.deleteProvider(p.id!).subscribe({
        next: () => {
          this.providers.update((l) => l.filter((x) => x.id !== p.id));
          this.toast.add({ severity: 'success', summary: 'Provider deleted', detail: p.name, life: 2500 });
        },
        error: (e) => this.toast.add({ severity: 'error', summary: 'Could not delete', detail: errorMessage(e) }),
      }),
    });
  }
}
