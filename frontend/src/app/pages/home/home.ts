import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { SelectButtonModule } from 'primeng/selectbutton';
import { SkeletonModule } from 'primeng/skeleton';
import { switchMap, tap } from 'rxjs';
import { ApiService, errorMessage } from '../../core/api.service';
import { Options, SearchCriteria, SearchResult } from '../../core/models';
import { PlanCard } from '../../shared/plan-card';

const NUMBER_FIELDS = ['max_premium', 'age', 'people', 'min_benefit', 'max_waiting_months'] as const;
const TEXT_FIELDS = ['currency', 'policy_type', 'cover_type', 'benefit_type'] as const;

@Component({
  selector: 'app-home',
  imports: [
    ReactiveFormsModule, ButtonModule, InputNumberModule, MessageModule,
    SelectModule, SelectButtonModule, SkeletonModule, PlanCard,
  ],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private api = inject(ApiService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);

  options = signal<Options | null>(null);
  result = signal<SearchResult | null>(null);
  loading = signal(true);
  error = signal('');
  showFilters = signal(false);

  waitingChoices = [
    { label: 'No waiting period', value: 0 },
    { label: 'Up to 3 months', value: 3 },
    { label: 'Up to 6 months', value: 6 },
    { label: 'Up to 9 months', value: 9 },
    { label: 'Up to 12 months', value: 12 },
  ];

  form = this.fb.group({
    currency: this.fb.control<string | null>(null),
    max_premium: this.fb.control<number | null>(null),
    policy_type: this.fb.control<string | null>(null),
    cover_type: this.fb.control<string | null>(null),
    age: this.fb.control<number | null>(null),
    people: this.fb.control<number | null>(null),
    benefit_type: this.fb.control<string | null>(null),
    min_benefit: this.fb.control<number | null>(null),
    max_waiting_months: this.fb.control<number | null>(null),
  });
  sort = this.fb.control<string>('premium_asc', { nonNullable: true });

  constructor() {
    this.api.options().subscribe({ next: (o) => this.options.set(o), error: (e) => this.error.set(errorMessage(e)) });

    this.route.queryParamMap.pipe(
      tap((q) => {
        const values: SearchCriteria = {};
        for (const k of TEXT_FIELDS) values[k] = q.get(k);
        for (const k of NUMBER_FIELDS) values[k] = q.has(k) ? Number(q.get(k)) : null;
        this.form.reset(values, { emitEvent: false });
        this.sort.setValue(q.get('sort') || 'premium_asc', { emitEvent: false });
        this.loading.set(true);
        this.error.set('');
      }),
      switchMap(() => this.api.searchPlans(this.criteria())),
      takeUntilDestroyed(inject(DestroyRef)),
    ).subscribe({
      next: (r) => { this.result.set(r); this.loading.set(false); },
      error: (e) => { this.error.set(errorMessage(e)); this.loading.set(false); },
    });

    this.sort.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.navigate());
  }

  private criteria(): SearchCriteria {
    return { ...this.form.getRawValue(), sort: this.sort.value };
  }

  hasFilters(): boolean {
    const v = this.form.getRawValue();
    return NUMBER_FIELDS.some((k) => v[k] !== null) || !!v.policy_type || !!v.cover_type || !!v.benefit_type;
  }

  search() {
    const v = this.form.getRawValue();
    // amounts need a currency
    if (!v.currency && (v.max_premium !== null || v.min_benefit !== null)) {
      this.form.patchValue({ currency: 'USD' });
    }
    this.navigate();
    setTimeout(() => document.getElementById('results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  clear() {
    this.form.reset({});
    this.showFilters.set(false);
    this.navigate();
  }

  private navigate() {
    const params: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(this.criteria())) {
      if (v !== null && v !== undefined && v !== '' && !(k === 'sort' && v === 'premium_asc')) params[k] = v;
    }
    this.router.navigate([], { queryParams: params });
  }

  // summary line above the results
  summary(): string[] {
    const v = this.form.getRawValue();
    const o = this.options();
    const cur = v.currency ?? 'USD';
    const out: string[] = [];
    if (v.max_premium !== null) out.push(`Up to ${cur} ${v.max_premium} a month`);
    if (v.age !== null) out.push(`Age ${v.age}`);
    if (v.cover_type) out.push(o?.cover_types.find((c) => c.value === v.cover_type)?.label ?? v.cover_type);
    if (v.people !== null) out.push(`${v.people} ${v.people === 1 ? 'person' : 'people'}`);
    if (v.benefit_type) out.push(o?.benefit_types.find((b) => b.value === v.benefit_type)?.label ?? v.benefit_type);
    if (v.min_benefit !== null) out.push(`Cover of at least ${cur} ${v.min_benefit}`);
    if (v.max_waiting_months !== null) out.push(v.max_waiting_months === 0 ? 'No waiting period' : `Wait of ${v.max_waiting_months} months or less`);
    return out;
  }

  policyTabs() {
    const icons: Record<string, string> = { term_life: 'pi-calendar', whole_life: 'pi-heart', funeral: 'pi-users' };
    return [
      { value: '', label: 'All plans', icon: 'pi-th-large' },
      ...(this.options()?.policy_types ?? []).map((c) => ({ ...c, icon: icons[c.value] ?? 'pi-circle' })),
    ];
  }

  pickPolicy(value: string) {
    this.form.patchValue({ policy_type: value || null });
    this.navigate();
  }

  openFullSearch() {
    this.showFilters.set(true);
    setTimeout(() => document.getElementById('filters')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  sortLabel(): string {
    return this.options()?.sort_options.find((s) => s.value === this.sort.value)?.label ?? '';
  }
}
