import { DatePipe, DecimalPipe, Location } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';
import { ApiService, errorMessage } from '../../core/api.service';
import { PlanDetail, PlatformContact } from '../../core/models';
import { ProviderLogo } from '../../shared/provider-logo';

@Component({
  selector: 'app-plan-detail',
  imports: [RouterLink, DecimalPipe, DatePipe, ButtonModule, MessageModule, SkeletonModule, TagModule, ProviderLogo],
  templateUrl: './plan-detail.html',
  styleUrl: './plan-detail.scss',
})
export class PlanDetailPage {
  private api = inject(ApiService);
  private location = inject(Location);
  id = input.required<string>();
  plan = signal<PlanDetail | null>(null);
  error = signal('');
  contact = signal<PlatformContact | null>(null);

  constructor() {
    this.api.contact().subscribe({ next: (c) => this.contact.set(c), error: () => {} });
    effect(() => {
      const id = Number(this.id());
      this.plan.set(null);
      this.error.set('');
      this.api.plan(id).subscribe({
        next: (p) => this.plan.set(p),
        error: (e) => this.error.set(e.status === 404 ? 'This plan is no longer listed.' : errorMessage(e)),
      });
    });
  }

  back() {
    if (history.length > 1) this.location.back();
  }

  telLink(phone: string) {
    return 'tel:' + phone.replace(/[^\d+]/g, '');
  }

  private enquiry(plan: string, provider: string) {
    return `Hello, I'm interested in the ${plan} plan from ${provider}.`;
  }

  whatsAppLink(number: string, plan: string, provider: string) {
    return `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(this.enquiry(plan, provider))}`;
  }

  mailLink(email: string, plan: string, provider: string) {
    return `mailto:${email}?subject=${encodeURIComponent('Enquiry: ' + plan)}&body=${encodeURIComponent(this.enquiry(plan, provider))}`;
  }
}
