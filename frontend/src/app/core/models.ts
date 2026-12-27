export interface Choice { value: string; label: string; }

export interface Options {
  policy_types: Choice[];
  cover_types: Choice[];
  benefit_types: Choice[];
  currencies: Choice[];
  price_statuses: Choice[];
  provider_types: Choice[];
  sort_options: Choice[];
  default_sort: string;
  stats: { active_plans: number; providers: number };
}

export interface ProviderSummary { id: number; name: string; logo: string | null; }

export interface ProviderPublic extends ProviderSummary {
  provider_type_label: string;
}

export interface PlatformContact {
  contact_person: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  address: string;
  office_hours: string;
  updated_at?: string;
}

export interface PlanSummary {
  id: number;
  name: string;
  provider: ProviderSummary;
  policy_type: string;
  policy_type_label: string;
  cover_type: string;
  cover_type_label: string;
  monthly_premium: string;
  currency: string;
  price_status: string;
  price_status_label: string;
  benefit_type: string;
  benefit_type_label: string;
  benefit_amount: string;
  policy_term_years: number | null;
  people_covered: number;
  who_is_covered: string;
  waiting_period_months: number;
  last_updated: string;
  is_stale: boolean;
}

export interface PlanDetail extends Omit<PlanSummary, 'provider'> {
  provider: ProviderPublic;
  services_description: string;
  extra_benefits: string;
  min_entry_age: number;
  max_entry_age: number;
  child_age_limit: number | null;
  main_exclusions: string;
  buy_url: string;
}

export interface SearchCriteria {
  currency?: string | null;
  max_premium?: number | null;
  policy_type?: string | null;
  cover_type?: string | null;
  age?: number | null;
  people?: number | null;
  benefit_type?: string | null;
  min_benefit?: number | null;
  max_waiting_months?: number | null;
  sort?: string | null;
}

export interface SearchResult {
  filtered: boolean;
  sort: string;
  count: number;
  results: PlanSummary[];
  closest: { plan: PlanSummary; differences: string[] }[];
  other_currency_count: number;
}

export interface Provider {
  id?: number;
  name: string;
  provider_type: string;
  provider_type_label?: string;
  logo?: string | null;
  plan_count?: number;
  updated_at?: string;
}

export interface AdminPlan {
  id?: number;
  provider: number | null;
  provider_name?: string;
  name: string;
  policy_type: string;
  policy_type_label?: string;
  cover_type: string;
  cover_type_label?: string;
  monthly_premium: string | number;
  currency: string;
  price_status: string;
  benefit_type: string;
  benefit_type_label?: string;
  benefit_amount: string | number;
  policy_term_years: number | null;
  services_description: string;
  extra_benefits: string;
  people_covered: number;
  who_is_covered: string;
  min_entry_age: number;
  max_entry_age: number;
  child_age_limit: number | null;
  waiting_period_months: number;
  main_exclusions: string;
  buy_url: string;
  last_updated: string;
  is_active: boolean;
  is_stale?: boolean;
}

export interface AppUser {
  id?: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  is_admin: boolean;
  is_active: boolean;
  password?: string;
  last_login?: string | null;
}
