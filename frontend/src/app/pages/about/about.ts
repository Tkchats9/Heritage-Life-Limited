import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-about',
  imports: [RouterLink],
  template: `    <div class="container py-4" style="max-width: 50rem">
      <h1 class="page-title h2">How Heritage Life Limited works</h1>
      <p class="lead">We collect information about funeral plans from providers and show it in the same format, so you can compare them more easily.</p>

      <section class="panel mb-3">
        <h2 class="h5">What we list</h2>
        <p>We list individual, family, and extended family or group funeral plans offered by insurers, funeral service providers, brokers and agents who send us their information.</p>
        <p class="mb-0"><strong>We do not list every funeral plan in Zimbabwe.</strong> A plan that suits you may be available elsewhere.</p>
      </section>

      <section class="panel mb-3">
        <h2 class="h5">How we decide what matches</h2>
        <p>A plan matches when it meets everything you entered:</p>
        <ul>
          <li>the monthly premium is at or below your budget, in the currency you chose;</li>
          <li>it is the type of cover you chose;</li>
          <li>it covers at least the number of people you entered;</li>
          <li>it pays the way you want (a "cash" or "services" choice also includes plans that pay both);</li>
          <li>the benefit is at least the amount you entered;</li>
          <li>the waiting period is no longer than you said you'd accept.</li>
        </ul>
        <p class="mb-0">If nothing matches, we show up to three of the closest plans and list exactly where each one falls short.
          "Closest" means the plan misses your needs by the smallest amount, counting each need you entered.</p>
      </section>

      <section class="panel mb-3">
        <h2 class="h5">How results are ordered</h2>
        <p>By default plans are ordered by monthly premium, lowest first. You can change this to benefit amount, waiting period,
          number of people covered, most recently updated, or provider name.</p>
        <p class="mb-0"><strong>The order is not a recommendation, and no provider pays to appear higher.</strong>
          The cheapest plan is not always the best value: it may pay less, cover fewer people, have a longer waiting period or more exclusions.</p>
      </section>

      <section class="panel mb-3">
        <h2 class="h5">About prices</h2>
        <p>Each price shows its currency and the date it was last updated. Most prices are <strong>indicative</strong>: your final premium
          depends on details you give the provider, such as the ages of the people covered. A price marked <strong>confirmed</strong> was confirmed by the provider on the date shown.</p>
        <p class="mb-0">Always confirm the price and read the full terms with the provider before you buy. We do not sell insurance.</p>
      </section>

      <section class="panel mb-3">
        <h2 class="h5">Your privacy</h2>
        <p class="mb-0">To compare plans you don't need to give your name, phone number or the details of your family.
          What you type in the search form is used only to show results and is not saved. We do not use tracking cookies.
          If you contact a provider, they will handle your information under their own privacy policy and Zimbabwe's Cyber and Data Protection Act.</p>
      </section>

      <a routerLink="/">← Back to comparing plans</a>
    </div>
  `,
})
export class About {}
