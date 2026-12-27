import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ApiService, errorMessage } from '../../core/api.service';
import { AdminPlan, Options, Provider } from '../../core/models';

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function fromIsoDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

@Component({
  selector: 'app-plan-form',
  imports: [
    ReactiveFormsModule, RouterLink, ButtonModule, DatePickerModule, InputNumberModule, InputTextModule,
    MessageModule, SelectModule, TextareaModule, ToggleSwitchModule,
  ],
  templateUrl: './plan-form.html',
})
export class PlanForm implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toast = inject(MessageService);
  private fb = inject(FormBuilder);

  id = input<string>();
  options = signal<Options | null>(null);
  providers = signal<Provider[]>([]);
  error = signal('');
  saving = signal(false);
  today = new Date();

  form = this.fb.group({
    provider: this.fb.control<number | null>(null, Validators.required),
    name: ['', [Validators.required, Validators.maxLength(150)]],
    policy_type: this.fb.control<string | null>(null, Validators.required),
    cover_type: this.fb.control<string | null>(null, Validators.required),
    monthly_premium: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
    currency: ['USD', Validators.required],
    price_status: ['indicative', Validators.required],
    benefit_type: this.fb.control<string | null>(null, Validators.required),
    benefit_amount: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
    policy_term_years: this.fb.control<number | null>(null),
    services_description: [''],
    extra_benefits: [''],
    people_covered: this.fb.control<number | null>(1, [Validators.required, Validators.min(1)]),
    who_is_covered: [''],
    min_entry_age: this.fb.control<number | null>(18, Validators.required),
    max_entry_age: this.fb.control<number | null>(65, Validators.required),
    child_age_limit: this.fb.control<number | null>(null),
    waiting_period_months: this.fb.control<number | null>(0, Validators.required),
    main_exclusions: [''],
    buy_url: ['', Validators.pattern(/^https?:\/\/.+/)],
    last_updated: this.fb.control<Date>(new Date(), { nonNullable: true, validators: Validators.required }),
    is_active: [true],
  });

  ngOnInit() {
    this.api.options().subscribe((o) => this.options.set(o));
    this.api.providers().subscribe((p) => {
      this.providers.set(p);
      const pre = Number(this.route.snapshot.queryParamMap.get('provider'));
      if (!this.id() && pre) this.form.patchValue({ provider: pre });
    });
    if (this.id()) {
      this.api.adminPlan(Number(this.id())).subscribe({
        next: (p) => this.form.patchValue({
          ...p,
          monthly_premium: Number(p.monthly_premium),
          benefit_amount: Number(p.benefit_amount),
          last_updated: fromIsoDate(p.last_updated),
        }),
        error: (e) => this.error.set(errorMessage(e)),
      });
    }
  }

  invalid(name: string) {
    const c = this.form.get(name);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please complete the highlighted fields.');
      return;
    }
    const v = this.form.getRawValue();
    const plan = { ...v, id: this.id() ? Number(this.id()) : undefined, last_updated: toIsoDate(v.last_updated) } as AdminPlan;
    this.saving.set(true);
    this.error.set('');
    this.api.savePlan(plan).subscribe({
      next: (saved) => {
        this.toast.add({ severity: 'success', summary: 'Plan saved', detail: saved.name, life: 2500 });
        this.router.navigate(['/admin/plans']);
      },
      error: (e) => { this.error.set(errorMessage(e)); this.saving.set(false); },
    });
  }
}
