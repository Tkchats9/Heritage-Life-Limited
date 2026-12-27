import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { ApiService, errorMessage } from '../../core/api.service';
import { Options, Provider } from '../../core/models';
import { ProviderLogo } from '../../shared/provider-logo';

@Component({
  selector: 'app-provider-form',
  imports: [ReactiveFormsModule, RouterLink, ButtonModule, InputTextModule, MessageModule, SelectModule, TextareaModule, ProviderLogo],
  template: `
    <a routerLink="/admin/providers" class="text-decoration-none small"><i class="pi pi-arrow-left me-1"></i>All providers</a>
    <h1 class="h3 page-title mt-2 mb-3">{{ id() ? 'Edit provider' : 'Add a provider' }}</h1>
    <form [formGroup]="form" (ngSubmit)="save()" novalidate class="panel" style="max-width: 48rem">
      <p class="small muted">Clients contact the platform, not the provider. Set the shared contact details under
        <a routerLink="/admin/settings">Platform details</a>.</p>
      <div class="row g-3">
        <div class="col-md-7">
          <label class="field-label" for="name">Name *</label>
          <input pInputText id="name" formControlName="name" class="w-100" [invalid]="invalid('name')" />
        </div>
        <div class="col-md-5">
          <label class="field-label" for="provider_type">Type *</label>
          <p-select inputId="provider_type" formControlName="provider_type" [options]="options()?.provider_types ?? []"
                    optionLabel="label" optionValue="value" />
        </div>
        <div class="col-12">
          <span class="field-label">Logo</span>
          <div class="d-flex align-items-center gap-3 flex-wrap">
            <app-provider-logo [name]="form.value.name || '?'" [logo]="preview()" [size]="64" />
            <input type="file" id="logo" accept="image/png,image/jpeg,image/webp,image/gif" (change)="pick($event)" class="form-control w-auto" aria-label="Upload logo" />
            @if (preview()) {
              <p-button label="Remove logo" [text]="true" severity="danger" size="small" (onClick)="dropLogo()" />
            }
          </div>
          <small class="field-hint">PNG, JPG, WebP or GIF, up to 1 MB.</small>
        </div>
      </div>
      @if (error()) { <p-message severity="error" [text]="error()" styleClass="mt-3" /> }
      <div class="d-flex gap-2 mt-4">
        <p-button type="submit" label="Save provider" icon="pi pi-check" [loading]="saving()" />
        <a pButton routerLink="/admin/providers" label="Cancel" [text]="true" severity="secondary"></a>
      </div>
    </form>
  `,
})
export class ProviderForm implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  private toast = inject(MessageService);
  id = input<string>();
  options = signal<Options | null>(null);
  preview = signal<string | null>(null);
  error = signal('');
  saving = signal(false);
  private file: File | null = null;
  private removeLogo = false;

  form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    provider_type: ['life_assurer', Validators.required],
  });

  ngOnInit() {
    this.api.options().subscribe((o) => this.options.set(o));
    if (this.id()) {
      this.api.provider(Number(this.id())).subscribe({
        next: (p) => { this.form.patchValue(p); this.preview.set(p.logo ?? null); },
        error: (e) => this.error.set(errorMessage(e)),
      });
    }
  }

  invalid(name: string) {
    const c = this.form.get(name);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  pick(ev: Event) {
    const f = (ev.target as HTMLInputElement).files?.[0] ?? null;
    if (f && f.size > 1024 * 1024) {
      this.error.set('Logo must be 1 MB or smaller.');
      (ev.target as HTMLInputElement).value = '';
      return;
    }
    this.file = f;
    this.removeLogo = false;
    if (f) this.preview.set(URL.createObjectURL(f));
  }

  dropLogo() {
    this.file = null;
    this.removeLogo = true;
    this.preview.set(null);
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); this.error.set('Please complete the highlighted fields.'); return; }
    this.saving.set(true);
    this.error.set('');
    const p: Provider = { ...this.form.getRawValue(), id: this.id() ? Number(this.id()) : undefined };
    this.api.saveProvider(p, this.file, this.removeLogo).subscribe({
      next: (saved) => {
        this.toast.add({ severity: 'success', summary: 'Provider saved', detail: saved.name, life: 2500 });
        this.router.navigate(['/admin/providers']);
      },
      error: (e) => { this.error.set(errorMessage(e)); this.saving.set(false); },
    });
  }
}
