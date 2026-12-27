import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { PlanSummary } from '../core/models';
import { ProviderLogo } from './provider-logo';

@Component({
  selector: 'app-plan-card',
  imports: [RouterLink, DecimalPipe, DatePipe, ButtonModule, TagModule, ProviderLogo],
  template: `
    @let p = plan();
    <article class="plan-card h-100">
      <header class="d-flex gap-3 align-items-start">
        <app-provider-logo [name]="p.provider.name" [logo]="p.provider.logo" />
        <div class="flex-grow-1 min-w-0">
          <div class="small muted text-truncate">{{ p.provider.name }}</div>
          <h3 class="h5 mb-1">{{ p.name }}</h3>
          <div class="d-flex flex-wrap gap-1">
            <p-tag [value]="p.policy_type_label" />
            <p-tag [value]="p.cover_type_label" severity="secondary" />
          </div>
        </div>
      </header>

      <div class="premium my-3">
        <span class="money h3 mb-0">{{ p.currency }} {{ p.monthly_premium | number: '1.2-2' }}</span>
        <span class="muted"> / month</span>
        <div class="small muted">
          {{ p.price_status === 'confirmed' ? 'Confirmed price' : 'Indicative price' }}
          · updated {{ p.last_updated | date: 'd MMM y' }}
          @if (p.is_stale) { <span class="text-warning-emphasis fw-semibold">· may be out of date</span> }
        </div>
      </div>

      <dl class="facts">
        <div><dt>Cover amount</dt><dd><span class="money">{{ p.currency }} {{ p.benefit_amount | number: '1.0-0' }}</span>@if (p.benefit_type !== 'cash') {<div class="small muted">{{ p.benefit_type_label }}</div>}</dd></div>
        <div><dt>Cover lasts</dt><dd>{{ p.policy_term_years ? p.policy_term_years + ' years' : 'For life' }}</dd></div>
        <div><dt>People covered</dt><dd>Up to {{ p.people_covered }}</dd></div>
        <div><dt>Waiting period</dt><dd>{{ p.waiting_period_months === 0 ? 'None' : p.waiting_period_months + ' months' }}</dd></div>
      </dl>

      <ng-content />

      <a pButton [routerLink]="['/plans', p.id]" label="See full details" icon="pi pi-arrow-right"
         iconPos="right" [outlined]="true" class="w-100 mt-auto"></a>
    </article>
  `,
  styles: `
    .plan-card { display: flex; flex-direction: column; background: #fff; border: 1px solid var(--heritage-border);
      border-radius: .75rem; padding: 1.1rem; }
    .premium .h3 { font-weight: 700; color: var(--heritage-ink); }
    .facts { margin: 0 0 1rem; display: grid; gap: .35rem; }
    .facts div { display: flex; justify-content: space-between; gap: 1rem; border-bottom: 1px dashed var(--heritage-border); padding-bottom: .3rem; }
    dt { font-weight: 500; color: var(--heritage-muted); }
    dd { margin: 0; text-align: right; }
    .min-w-0 { min-width: 0; }
  `,
})
export class PlanCard {
  plan = input.required<PlanSummary>();
}
