import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { TextareaModule } from 'primeng/textarea';
import { ApiService, errorMessage } from '../../core/api.service';
import { PlatformContact } from '../../core/models';

@Component({
  selector: 'app-platform-settings',
  imports: [DatePipe, ReactiveFormsModule, ButtonModule, InputTextModule, MessageModule, TextareaModule],
  template: `
    <h1 class="h3 page-title mb-1">Platform details</h1>
    <p class="muted mb-3">These contact details are shown to clients on every plan, for all providers.</p>
    <form [formGroup]="form" (ngSubmit)="save()" novalidate class="panel" style="max-width: 48rem">
      <div class="row g-3">
        <div class="col-md-6">
          <label class="field-label" for="contact_person">Contact person or desk</label>
          <input pInputText id="contact_person" formControlName="contact_person" class="w-100" placeholder="e.g. Sales desk" />
        </div>
        <div class="col-md-6">
          <label class="field-label" for="office_hours">Office hours</label>
          <input pInputText id="office_hours" formControlName="office_hours" class="w-100" placeholder="e.g. Mon–Fri, 8am–5pm" />
        </div>
        <div class="col-md-6">
          <label class="field-label" for="phone">Phone</label>
          <input pInputText id="phone" formControlName="phone" type="tel" class="w-100" />
        </div>
        <div class="col-md-6">
          <label class="field-label" for="whatsapp">WhatsApp number</label>
          <input pInputText id="whatsapp" formControlName="whatsapp" type="tel" class="w-100" placeholder="e.g. +263 77 000 0000" />
          <small class="field-hint">Include the country code so the WhatsApp link works.</small>
        </div>
        <div class="col-md-6">
          <label class="field-label" for="email">Email</label>
          <input pInputText id="email" formControlName="email" type="email" class="w-100" [invalid]="invalid('email')" />
        </div>
        <div class="col-md-6">
          <label class="field-label" for="website">Website</label>
          <input pInputText id="website" formControlName="website" class="w-100" placeholder="https://" [invalid]="invalid('website')" />
        </div>
        <div class="col-12">
          <label class="field-label" for="address">Address</label>
          <textarea pTextarea id="address" formControlName="address" rows="2" class="w-100"></textarea>
        </div>
      </div>
      @if (error()) { <p-message severity="error" [text]="error()" styleClass="mt-3" /> }
      <div class="d-flex align-items-center gap-3 mt-4">
        <p-button type="submit" label="Save details" icon="pi pi-check" [loading]="saving()" />
        @if (updated()) { <span class="small muted">Last saved {{ updated() | date: 'd MMM y, HH:mm' }}</span> }
      </div>
    </form>
  `,
})
export class PlatformSettingsPage {
  private api = inject(ApiService);
  private toast = inject(MessageService);
  error = signal('');
  saving = signal(false);
  updated = signal<string | null>(null);

  form = inject(FormBuilder).nonNullable.group({
    contact_person: [''],
    phone: [''],
    whatsapp: [''],
    email: ['', Validators.email],
    website: ['', Validators.pattern(/^https?:\/\/.+/)],
    address: [''],
    office_hours: [''],
  });

  constructor() {
    this.api.platformSettings().subscribe({
      next: (s) => { this.form.patchValue(s); this.updated.set(s.updated_at ?? null); },
      error: (e) => this.error.set(errorMessage(e)),
    });
  }

  invalid(name: string) {
    const c = this.form.get(name);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); this.error.set('Please fix the highlighted fields.'); return; }
    this.saving.set(true);
    this.error.set('');
    this.api.savePlatformSettings(this.form.getRawValue() as PlatformContact).subscribe({
      next: (s) => {
        this.saving.set(false);
        this.updated.set(s.updated_at ?? null);
        this.toast.add({ severity: 'success', summary: 'Platform details saved', life: 2500 });
      },
      error: (e) => { this.error.set(errorMessage(e)); this.saving.set(false); },
    });
  }
}
