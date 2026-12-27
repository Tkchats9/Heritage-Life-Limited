import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { PasswordModule } from 'primeng/password';
import { errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, ButtonModule, InputTextModule, MessageModule, PasswordModule],
  template: `
    <div class="container py-5" style="max-width: 26rem">
      <form class="panel" [formGroup]="form" (ngSubmit)="submit()">
        <h1 class="h4 page-title">Sign in</h1>
        <p class="small muted">Sign in to manage plans, providers and users.</p>
        @if (route.snapshot.queryParamMap.get('expired')) {
          <p-message severity="warn" text="Your session ended. Please sign in again." styleClass="mb-3" />
        }
        @if (error()) { <p-message severity="error" [text]="error()" styleClass="mb-3" /> }
        <div class="mb-3">
          <label class="field-label" for="username">Username</label>
          <input pInputText id="username" formControlName="username" autocomplete="username" class="w-100" />
        </div>
        <div class="mb-4">
          <label class="field-label" for="password">Password</label>
          <p-password inputId="password" formControlName="password" [feedback]="false" [toggleMask]="true"
                      autocomplete="current-password" styleClass="w-100" />
        </div>
        <p-button type="submit" label="Sign in" icon="pi pi-sign-in" [loading]="busy()" [disabled]="form.invalid" styleClass="w-100" />
      </form>
    </div>
  `,
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  protected route = inject(ActivatedRoute);
  error = signal('');
  busy = signal(false);
  form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  submit() {
    const { username, password } = this.form.getRawValue();
    this.busy.set(true);
    this.error.set('');
    this.auth.login(username, password).subscribe({
      next: () => {
        const next = this.route.snapshot.queryParamMap.get('next');
        this.router.navigateByUrl(next?.startsWith('/') && !next.startsWith('//') ? next : this.auth.isAdmin() ? '/admin' : '/');
      },
      error: (e) => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }
}
