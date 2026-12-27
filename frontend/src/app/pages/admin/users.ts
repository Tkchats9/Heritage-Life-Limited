import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { PasswordModule } from 'primeng/password';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { AppUser } from '../../core/models';

@Component({
  selector: 'app-users',
  imports: [
    DatePipe, ReactiveFormsModule, ButtonModule, DialogModule, InputTextModule, MessageModule,
    PasswordModule, TableModule, TagModule, ToggleSwitchModule,
  ],
  template: `
    <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
      <div>
        <h1 class="h3 page-title mb-0">Users</h1>
        <p class="small muted mb-0">Everyone needs an account to see plans. Admins can also manage plans, providers and users.</p>
      </div>
      <p-button label="Add user" icon="pi pi-user-plus" (onClick)="open()" />
    </div>
    @if (error()) { <p-message severity="error" [text]="error()" styleClass="mb-3" /> }

    <p-table [value]="users()" [loading]="loading()" [tableStyle]="{ 'min-width': '44rem' }" styleClass="p-datatable-sm">
      <ng-template #header>
        <tr><th>Username</th><th>Name</th><th>Role</th><th>Status</th><th>Last sign-in</th><th class="text-end">Actions</th></tr>
      </ng-template>
      <ng-template #body let-u>
        <tr [class.inactive]="!u.is_active">
          <td class="fw-semibold">{{ u.username }} @if (u.username === auth.username()) { <span class="small muted">(you)</span> }</td>
          <td>{{ u.first_name }} {{ u.last_name }}</td>
          <td><p-tag [value]="u.is_admin ? 'Admin' : 'User'" [severity]="u.is_admin ? 'info' : 'secondary'" /></td>
          <td>{{ u.is_active ? 'Active' : 'Disabled' }}</td>
          <td class="small">{{ u.last_login ? (u.last_login | date: 'd MMM y, HH:mm') : 'Never' }}</td>
          <td class="text-end text-nowrap">
            <p-button icon="pi pi-pencil" [text]="true" [rounded]="true" ariaLabel="Edit" (onClick)="open(u)" />
            @if (u.username !== auth.username()) {
              <p-button icon="pi pi-trash" severity="danger" [text]="true" [rounded]="true" ariaLabel="Delete" (onClick)="remove(u)" />
            }
          </td>
        </tr>
      </ng-template>
    </p-table>

    <p-dialog [header]="editing()?.id ? 'Edit user' : 'Add user'" [visible]="!!editing()" (visibleChange)="!$event && editing.set(null)"
              [modal]="true" [style]="{ width: '30rem' }" [breakpoints]="{ '575px': '95vw' }">
      <form [formGroup]="form" (ngSubmit)="save()" novalidate id="user-form">
        <div class="mb-3">
          <label class="field-label" for="u_username">Username *</label>
          <input pInputText id="u_username" formControlName="username" class="w-100" autocomplete="off" />
        </div>
        <div class="row g-2 mb-3">
          <div class="col-6">
            <label class="field-label" for="u_first">First name</label>
            <input pInputText id="u_first" formControlName="first_name" class="w-100" />
          </div>
          <div class="col-6">
            <label class="field-label" for="u_last">Last name</label>
            <input pInputText id="u_last" formControlName="last_name" class="w-100" />
          </div>
        </div>
        <div class="mb-3">
          <label class="field-label" for="u_email">Email</label>
          <input pInputText id="u_email" formControlName="email" type="email" class="w-100" />
        </div>
        <div class="mb-3">
          <label class="field-label" for="u_password">{{ editing()?.id ? 'New password' : 'Password *' }}</label>
          <p-password inputId="u_password" formControlName="password" [feedback]="false" [toggleMask]="true"
                      autocomplete="new-password" styleClass="w-100" />
          <small class="field-hint">{{ editing()?.id ? 'Leave blank to keep the current password.' : 'At least 8 characters, not only numbers.' }}</small>
        </div>
        <div class="d-flex flex-column gap-2">
          <label class="d-flex align-items-center gap-2"><p-toggleswitch formControlName="is_admin" /> Admin (can manage plans, providers and users)</label>
          <label class="d-flex align-items-center gap-2"><p-toggleswitch formControlName="is_active" /> Active (can sign in)</label>
        </div>
        @if (formError()) { <p-message severity="error" [text]="formError()" styleClass="mt-3" /> }
      </form>
      <ng-template #footer>
        <p-button label="Cancel" [text]="true" severity="secondary" (onClick)="editing.set(null)" />
        <p-button label="Save user" icon="pi pi-check" [loading]="saving()" (onClick)="save()" />
      </ng-template>
    </p-dialog>
  `,
  styles: `:host ::ng-deep tr.inactive td { color: #8a9693; }`,
})
export class Users {
  private api = inject(ApiService);
  private confirm = inject(ConfirmationService);
  private toast = inject(MessageService);
  protected auth = inject(AuthService);

  users = signal<AppUser[]>([]);
  loading = signal(true);
  error = signal('');
  editing = signal<AppUser | null>(null);
  saving = signal(false);
  formError = signal('');

  form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    first_name: [''],
    last_name: [''],
    email: ['', Validators.email],
    password: [''],
    is_admin: [false],
    is_active: [true],
  });

  constructor() {
    this.load();
  }

  private load() {
    this.api.users().subscribe({
      next: (u) => { this.users.set(u); this.loading.set(false); },
      error: (e) => { this.error.set(errorMessage(e)); this.loading.set(false); },
    });
  }

  isSelf() {
    return this.editing()?.username === this.auth.username();
  }

  open(u?: AppUser) {
    const blank: AppUser = { username: '', first_name: '', last_name: '', email: '', is_admin: false, is_active: true };
    const user = u ?? blank;
    this.form.reset({ ...user, password: '' });
    const self = user.username === this.auth.username();
    for (const c of [this.form.controls.is_admin, this.form.controls.is_active]) {
      if (self) c.disable(); else c.enable();
    }
    this.formError.set('');
    this.editing.set(user);
  }

  save() {
    const current = this.editing();
    if (!current) return;
    const v = this.form.getRawValue();
    if (this.form.invalid || (!current.id && !v.password)) {
      this.form.markAllAsTouched();
      this.formError.set(current.id ? 'Please fix the highlighted fields.' : 'Enter a username and a password.');
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    this.api.saveUser({ ...v, id: current.id }).subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.editing.set(null);
        this.toast.add({ severity: 'success', summary: 'User saved', detail: saved.username, life: 2500 });
        this.load();
      },
      error: (e) => { this.formError.set(errorMessage(e)); this.saving.set(false); },
    });
  }

  remove(u: AppUser) {
    this.confirm.confirm({
      header: 'Delete user?',
      message: `Delete "${u.username}"? They will no longer be able to sign in. To keep the account but block sign-in, edit it and switch off Active instead.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete', rejectLabel: 'Cancel',
      acceptButtonProps: { severity: 'danger' }, rejectButtonProps: { text: true, severity: 'secondary' },
      accept: () => this.api.deleteUser(u.id!).subscribe({
        next: () => { this.users.update((l) => l.filter((x) => x.id !== u.id)); this.toast.add({ severity: 'success', summary: 'User deleted', detail: u.username, life: 2500 }); },
        error: (e) => this.toast.add({ severity: 'error', summary: 'Could not delete', detail: errorMessage(e) }),
      }),
    });
  }
}
