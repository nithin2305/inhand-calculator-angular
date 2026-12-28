import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { calculate, defaults, reverseSalary, SalaryInput, SalaryResult, Period, annualFactors } from './tax-engine';
import { currencies, Currency, FxService } from './fx.service';

type Mode = 'salary' | 'reverse' | 'compare' | 'savings';
@Component({
  selector: 'app-inhand-calculator', standalone: true, imports: [CommonModule, FormsModule],
  templateUrl: './inhand-calculator.component.html', styleUrls: ['./inhand-calculator.component.css'],
})
export class InhandCalculatorComponent {
  readonly fx = inject(FxService);
  readonly currencies = currencies;
  readonly InfinityValue = Infinity;
  readonly modes: {key: Mode; label: string}[] = [
    {key:'salary',label:'Salary'}, {key:'reverse',label:'Reverse'}, {key:'compare',label:'Compare offers'}, {key:'savings',label:'Savings'}
  ];
  mode = signal<Mode>('salary');
  settings = signal<SalaryInput>({...defaults});
  inputCurrency = signal<Currency>('PGK');
  displayCurrency = signal<Currency>('PGK');
  manualRate = signal<number | null>(null);
  advanced = signal(false);
  showSlabs = signal(false);
  dark = signal(false);
  compareAmount = signal<number | null>(null);
  compareEmployer = signal<number>(0);
  compareEmployee = signal<number>(0);
  compareTaxableCash = signal<number>(0);
  compareTaxableNonCash = signal<number>(0);
  compareExempt = signal<number>(0);
  target = signal<number | null>(null);
  expenses = signal<number>(0);
  remittance = signal<number>(0);
  remittanceFee = signal<number>(0);
  fxMarkup = signal<number>(0);
  remittanceCurrency = signal<Currency>('INR');
  payday = signal('');
  notice = signal('');
  saved = signal<{name:string;settings:SalaryInput;currency:Currency;manualRate:number|null}[]>([]);
  inputRate = computed(() => this.inputCurrency() === 'PGK' ? 1 : (this.manualRate() ?? (this.fx.rates()[this.inputCurrency()] ? 1 / this.fx.rates()[this.inputCurrency()]! : 0)));
  outputRate = computed(() => this.fx.rates()[this.displayCurrency()] ?? 0);
  result = computed(() => calculate({...this.settings(), fx: this.inputRate()}));
  comparison = computed(() => this.compareAmount() === null ? null : calculate({...this.settings(), amount:this.compareAmount()!, fx:this.inputRate(), employerSuper:this.compareEmployer(), employeeSuper:this.compareEmployee(), taxableCash:this.compareTaxableCash(), taxableNonCash:this.compareTaxableNonCash(), exemptCash:this.compareExempt()}));
  required = computed(() => this.target() === null ? null : reverseSalary(this.target()!, this.settings()));
  payMonths = computed(() => {
    const value = this.payday(); if (!value) return [];
    const start = new Date(value + 'T00:00:00Z');
    if (isNaN(start.getTime())) return [];
    const counts = Array(12).fill(0) as number[];
    const year = 2027;
    const jan = Date.UTC(year, 0, 1); const end = Date.UTC(year+1,0,1); const interval = 14*86400000;
    let t = start.getTime() + Math.ceil((jan - start.getTime()) / interval)*interval;
    for (; t < end; t += interval) counts[new Date(t).getUTCMonth()]++;
    return counts.map((count,i) => ({month:new Date(Date.UTC(year,i,1)).toLocaleDateString('en',{month:'short',timeZone:'UTC'}),count}));
  });
  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem('png-salary-scenarios') || '[]'); if (Array.isArray(saved)) this.saved.set(saved);
      this.dark.set(localStorage.getItem('png-theme') === 'dark');
      const q = new URLSearchParams(location.search);
      if(q.has('scenario')) {
        const state = JSON.parse(q.get('scenario')!);
        if (state.settings && calculate({...defaults,...state.settings,fx:1}) && currencies.includes(state.currency)) {
          this.settings.set({...defaults,...state.settings}); this.inputCurrency.set(state.currency);
          this.manualRate.set(typeof state.manualRate === 'number' && state.manualRate > 0 ? state.manualRate : null);
        }
      } else if(q.has('g')) {
        // Older explicitly shared links remain usable.
        const amount = Number(q.get('g')), cur = q.get('cur') || 'AUD', period = q.get('per') || 'annual';
        const superPct = Number(q.get('sup') ?? 6);
        if (Number.isFinite(amount) && amount >= 0 && currencies.includes(cur as Currency) && ['annual','monthly','fortnightly'].includes(period) && superPct >= 0 && superPct <= 100) {
          this.inputCurrency.set(cur as Currency);
          this.settings.update(s => ({...s, amount, period:period as Period, residency:q.get('res') === 'nonResident' ? 'nonResident' : 'resident', employeeSuper:q.get('sm') === 'excluded' ? 0 : superPct, employerSuper:q.get('sm') === 'excluded' ? superPct : 0, dependants:Math.min(3,Math.max(0,Number(q.get('dep'))||0))}));
        }
      }
      // Salary details should not remain in the address bar after opening a shared link.
      if(q.has('scenario') || q.has('g')) history.replaceState(null,'',location.pathname);
    } catch { /* Invalid link or unavailable storage */ }
  }
  patch<K extends keyof SalaryInput>(key: K, value: SalaryInput[K]) { this.settings.update(s => ({...s,[key]:value})); }
  numeric(key: keyof SalaryInput, value: number | null) { this.settings.update(s => ({...s,[key]:value ?? 0})); }
  changeCurrency(c: Currency) { this.inputCurrency.set(c); this.manualRate.set(null); }
  citizen() { this.patch('employeeSuper',6); this.patch('employerSuper',8.4); }
  expatriate() { this.patch('employeeSuper',0); this.patch('employerSuper',0); }
  reset() {this.settings.set({...defaults}); this.inputCurrency.set('PGK'); this.displayCurrency.set('PGK'); this.manualRate.set(null); this.compareAmount.set(null); this.compareEmployer.set(0); this.compareEmployee.set(0); this.compareTaxableCash.set(0); this.compareTaxableNonCash.set(0); this.compareExempt.set(0); this.target.set(null); this.expenses.set(0); this.remittance.set(0); this.remittanceFee.set(0); this.fxMarkup.set(0); this.remittanceCurrency.set('INR'); this.payday.set(''); this.notice.set('Inputs reset');}
  toggleTheme() { this.dark.update(v => !v); try {localStorage.setItem('png-theme',this.dark() ? 'dark' : 'light');} catch {} }
  money(n: number, c: Currency = this.displayCurrency()): string {
    const r = this.fx.rates()[c]; if (!r || !Number.isFinite(n)) return 'Unavailable';
    return new Intl.NumberFormat(c === 'INR' ? 'en-IN' : 'en-PG',{style:'currency',currency:c,minimumFractionDigits:2,maximumFractionDigits:2}).format(n*r);
  }
  amount(n: number): string {return new Intl.NumberFormat('en-PG',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);}
  periodText(): string {return this.settings().basis === 'fortnightly' ? 'Fortnightly' : 'Annual';}
  share() {
    const state = {settings:this.settings(),currency:this.inputCurrency(),manualRate:this.manualRate()};
    const url = new URL(location.href); url.search = ''; url.searchParams.set('scenario',JSON.stringify(state));
    navigator.clipboard?.writeText(url.href).then(()=>this.notice.set('Share link copied. It contains your salary details.'),()=>this.notice.set('Could not copy. Try a secure browser.')) ?? this.notice.set('Clipboard unavailable.');
  }
  save() {
    const list = [...this.saved(),{name:'Scenario '+new Date().toLocaleString(),settings:{...this.settings()},currency:this.inputCurrency(),manualRate:this.manualRate()}].slice(-20);
    try { localStorage.setItem('png-salary-scenarios',JSON.stringify(list)); this.saved.set(list); this.notice.set('Scenario saved on this device.'); } catch {this.notice.set('Local storage unavailable.');}
  }
  restore(i: number) {const v=this.saved()[i]; if(v){this.settings.set({...v.settings});this.inputCurrency.set(v.currency);this.manualRate.set(v.manualRate);}}
  remove(i:number) {const list=this.saved().filter((_,j)=>i!==j);try{localStorage.setItem('png-salary-scenarios',JSON.stringify(list));this.saved.set(list);}catch{this.notice.set('Could not remove saved scenario.');}}
  exportCsv(r: SalaryResult) {
    const rows=[['PNG salary estimate 2027','PGK per year'],['Basic salary',r.baseSalary],['Taxable income',r.taxableIncome],['Tax',r.annualTax],['Employee super',r.employeeContribution],['Employer super',r.employerContribution],['Net',r.annualNet],['Package',r.totalPackage]];
    const blob=new Blob([rows.map(row=>row.join(',')).join('\n')],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='png-salary-2027.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  print(){window.print();}
  remitted():string { const rate=this.fx.rates()[this.remittanceCurrency()]; return rate ? new Intl.NumberFormat('en',{style:'currency',currency:this.remittanceCurrency()}).format(Math.max(0,Math.max(0,this.remittance())-Math.max(0,this.remittanceFee()))*rate*(1-Math.max(0,Math.min(100,this.fxMarkup()))/100)) : 'Rate unavailable'; }
  get annualFactor() {return annualFactors[this.settings().period];}
}
