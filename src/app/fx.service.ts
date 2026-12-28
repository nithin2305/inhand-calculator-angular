import { Injectable, signal } from '@angular/core';

export const currencies = ['PGK', 'AUD', 'USD', 'INR', 'GBP', 'EUR', 'PHP'] as const;
export type Currency = typeof currencies[number];
type Rates = Partial<Record<Currency, number>>;
interface RateCache { rates: Rates; updated: string }
@Injectable({providedIn: 'root'})
export class FxService {
  rates = signal<Rates>({PGK: 1});
  updated = signal('');
  status = signal('Fetching reference rates…');
  private key = 'png-fx-v2';
  constructor() {
    try {
      const cached = JSON.parse(localStorage.getItem(this.key) || 'null') as RateCache | null;
      if (cached?.rates?.PGK === 1) {
        this.rates.set(cached.rates); this.updated.set(cached.updated);
        this.status.set('Cached rates');
      }
    } catch { /* Storage unavailable */ }
    void this.refresh();
  }
  async refresh() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch('https://open.er-api.com/v6/latest/PGK', {signal: controller.signal});
      if (!response.ok) throw new Error('FX HTTP error');
      const data = await response.json();
      if (data.result !== 'success' || data.base_code !== 'PGK' || data.rates?.PGK !== 1) throw new Error('Bad FX response');
      const rates: Rates = {PGK: 1};
      for (const cur of currencies) {
        const rate = data.rates[cur];
        if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) rates[cur] = rate;
      }
      this.rates.set(rates);
      this.updated.set(data.time_last_update_utc || '');
      this.status.set('Latest reference rates');
      try { localStorage.setItem(this.key, JSON.stringify({rates, updated: this.updated()})); } catch {}
    } catch {
      this.status.set(this.updated() ? 'Offline · cached rates' : 'FX unavailable · PGK or manual rate');
    } finally { clearTimeout(timeout); }
  }
}
