import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { TooltipModule } from 'primeng/tooltip';
import { ApiService, errorMessage } from '../../core/api.service';
import { AdminPlan, Provider } from '../../core/models';

@Component({
  selector: 'app-plan-list',
  imports: [
    DatePipe, DecimalPipe, FormsModule, RouterLink, ButtonModule, IconFieldModule, InputIconModule,
    InputTextModule, MessageModule, SelectModule, TableModule, TagModule, ToggleSwitchModule, TooltipModule,
  ],
  template: `
    <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
      <div>
        <h1 class="h3 page-title mb-0">Life insurance plans</h1>
        <p class="small muted mb-0">{{ activeCount() }} active · {{ plans().length - activeCount() }} hidden from clients</p>
      </div>
      <a pButton routerLink="new" label="Add plan" icon="pi pi-plus"></a>
    </div>
    @if (error()) { <p-message severity="error" [text]="error()" styleClass="mb-3" /> }

    <div class="row g-2 mb-3">
      <div class="col-md-6">
        <p-iconfield>
          <p-inputicon class="pi pi-search" />
          <input pInputText type="search" [(ngModel)]="query" placeholder="Search plan or provider" class="w-100" aria-label="Search plans" />
        </p-iconfield>
      </div>
      <div class="col-md-6">
        <p-select [options]="providers()" [(ngModel)]="providerId" optionLabel="name" optionValue="id"
                  placeholder="All providers" [showClear]="true" ariaLabel="Filter by provider" />
      </div>
    </div>

    <p-table [value]="filtered()" [loading]="loading()" dataKey="id" [paginator]="filtered().length > 15" [rows]="15"
             [tableStyle]="{ 'min-width': '60rem' }" sortMode="single" styleClass="p-datatable-sm bg-white">
      <ng-template #header>
        <tr>
          <th pSortableColumn="name">Plan <p-sortIcon field="name" /></th>
          <th pSortableColumn="provider_name">Provider <p-sortIcon field="provider_name" /></th>
          <th>Type</th>
          <th pSortableColumn="monthly_premium" class="text-end">Premium <p-sortIcon field="monthly_premium" /></th>
          <th pSortableColumn="last_updated">Updated <p-sortIcon field="last_updated" /></th>
          <th>Visible to clients</th>
          <th class="text-end">Actions</th>
        </tr>
      </ng-template>
      <ng-template #body let-p>
        <tr [class.inactive]="!p.is_active">
          <td><a [routerLink]="[p.id]" class="fw-semibold text-decoration-none">{{ p.name }}</a></td>
          <td>{{ p.provider_name }}</td>
          <td>{{ p.policy_type_label }}<div class="small muted">{{ p.cover_type_label }}</div></td>
          <td class="text-end money">{{ p.currency }} {{ p.monthly_premium | number: '1.2-2' }}</td>
          <td>
            {{ p.last_updated | date: 'd MMM y' }}
            @if (p.is_stale) { <p-tag value="Stale" severity="warn" class="ms-1" pTooltip="Not updated for over 6 months" /> }
          </td>
          <td>
            <p-toggleswitch [ngModel]="p.is_active" (onChange)="toggle(p)" [ariaLabel]="'Show ' + p.name + ' to clients'" />
            <span class="small ms-2">{{ p.is_active ? 'Active' : 'Inactive' }}</span>
          </td>
          <td class="text-end text-nowrap">
            <a pButton [routerLink]="[p.id]" icon="pi pi-pencil" [text]="true" [rounded]="true" aria-label="Edit" pTooltip="Edit"></a>
            <p-button icon="pi pi-trash" severity="danger" [text]="true" [rounded]="true" ariaLabel="Delete" pTooltip="Delete" (onClick)="remove(p)" />
          </td>
        </tr>
      </ng-template>
      <ng-template #emptymessage>
        <tr><td colspan="7" class="text-center muted py-4">No plans found.</td></tr>
      </ng-template>
    </p-table>
  `,
  styles: `:host ::ng-deep tr.inactive td { color: #8a9693; } `,
})
export class PlanList {
  private api = inject(ApiService);
  private confirm = inject(ConfirmationService);
  private toast = inject(MessageService);

  plans = signal<AdminPlan[]>([]);
  providers = signal<Provider[]>([]);
  loading = signal(true);
  error = signal('');
  query = signal('');
  providerId = signal<number | null>(null);

  activeCount = computed(() => this.plans().filter((p) => p.is_active).length);
  filtered = computed(() => {
    const q = this.query().toLowerCase().trim();
    const pid = this.providerId();
    return this.plans().filter((p) =>
      (!pid || p.provider === pid) &&
      (!q || p.name.toLowerCase().includes(q) || (p.provider_name ?? '').toLowerCase().includes(q)));
  });

  constructor() {
    this.api.providers().subscribe((p) => this.providers.set(p));
    this.api.adminPlans().subscribe({
      next: (p) => { this.plans.set(p); this.loading.set(false); },
      error: (e) => { this.error.set(errorMessage(e)); this.loading.set(false); },
    });
  }

  toggle(plan: AdminPlan) {
    this.api.togglePlan(plan.id!).subscribe({
      next: (updated) => {
        this.plans.update((list) => list.map((p) => (p.id === updated.id ? updated : p)));
        this.toast.add({
          severity: 'success',
          summary: updated.is_active ? 'Plan is now visible to clients' : 'Plan hidden from clients',
          detail: updated.name, life: 2500,
        });
      },
      error: (e) => this.toast.add({ severity: 'error', summary: 'Could not change visibility', detail: errorMessage(e) }),
    });
  }

  remove(plan: AdminPlan) {
    this.confirm.confirm({
      header: 'Delete plan?',
      message: `Delete "${plan.name}" permanently? To hide it from clients but keep the record, switch it to inactive instead.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete', rejectLabel: 'Cancel',
      acceptButtonProps: { severity: 'danger' }, rejectButtonProps: { text: true, severity: 'secondary' },
      accept: () => this.api.deletePlan(plan.id!).subscribe({
        next: () => {
          this.plans.update((l) => l.filter((p) => p.id !== plan.id));
          this.toast.add({ severity: 'success', summary: 'Plan deleted', detail: plan.name, life: 2500 });
        },
        error: (e) => this.toast.add({ severity: 'error', summary: 'Could not delete', detail: errorMessage(e) }),
      }),
    });
  }
}
