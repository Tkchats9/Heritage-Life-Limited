import { Component, computed, input } from '@angular/core';

// logo, or initials if there is none
@Component({
  selector: 'app-provider-logo',
  template: `
    @if (logo()) {
      <img [src]="logo()" [alt]="name() + ' logo'" [style.width.px]="size()" [style.height.px]="size()" />
    } @else {
      <span class="initials" aria-hidden="true" [style.width.px]="size()" [style.height.px]="size()">{{ initials() }}</span>
    }
  `,
  styles: `
    :host { flex-shrink: 0; }
    img { object-fit: contain; border-radius: .5rem; background: #fff; border: 1px solid var(--heritage-border); }
    .initials { display: inline-flex; align-items: center; justify-content: center; border-radius: .5rem;
      background: #e3efed; color: var(--heritage-ink); font-weight: 700; }
  `,
})
export class ProviderLogo {
  name = input.required<string>();
  logo = input<string | null>(null);
  size = input(48);
  initials = computed(() =>
    this.name().split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase(),
  );
}
