/** PNG 2027 SWT, effective 1 January 2027.
 * IRC public notice dated 15 December 2026; annual and fortnightly bands.
 * Annual estimates are not a substitute for actual pay-period withholding.
 */
export type Residency = 'resident' | 'nonResident';
export type Basis = 'annual' | 'fortnightly';
export type Period = 'annual' | 'monthly' | 'fortnightly';
export interface SalaryInput {
  amount: number; period: Period; fx: number; residency: Residency;
  declaration: boolean; dependants: number; employeeSuper: number; employerSuper: number;
  packageIncludesEmployer: boolean; taxableCash: number; taxableNonCash: number;
  exemptCash: number; deductions: number; basis: Basis;
}
export const defaults: SalaryInput = {
  amount: 0, period: 'annual', fx: 1, residency: 'resident', declaration: true,
  dependants: 0, employeeSuper: 0, employerSuper: 0, packageIncludesEmployer: false,
  taxableCash: 0, taxableNonCash: 0, exemptCash: 0, deductions: 0, basis: 'fortnightly',
};
export const annualFactors: Record<Period, number> = {annual: 1, monthly: 12, fortnightly: 26};
const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const money = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1e12;
export function taxBreakdown(income: number, residency: Residency, basis: Basis, declaration = true) {
  const limits = declaration ? (basis === 'annual' ? [20000, 33000, 70000, 250000, Infinity] : [770, 1270, 2693, 9615, Infinity]) : [Infinity];
  const rates = declaration ? [residency === 'resident' ? 0 : .22, .25, .35, .40, .42] : [.42];
  let lower = 0;
  return limits.map((upper, i) => {
    const taxable = Math.max(0, Math.min(income, upper) - lower);
    const slab = {from: lower, to: upper, rate: rates[i], taxable, tax: taxable * rates[i]};
    lower = upper;
    return slab;
  });
}
export function dependantCredit(tax: number, count: number, residency: Residency, declaration: boolean, basis: Basis) {
  if (residency !== 'resident' || !declaration || count < 1) return 0;
  const divisor = basis === 'fortnightly' ? 26 : 1;
  const annualTax = tax * divisor;
  const credit = Math.min(annualTax * .15, 450) + Math.min(2, count - 1) * Math.min(annualTax * .10, 300);
  return Math.min(credit, annualTax * .35, 1050, annualTax) / divisor;
}
export function calculate(input: SalaryInput) {
  const {amount, period, fx, residency, declaration, dependants, employeeSuper, employerSuper,
    packageIncludesEmployer, taxableCash, taxableNonCash, exemptCash, deductions, basis} = input;
  if (![amount, fx, employeeSuper, employerSuper, taxableCash, taxableNonCash, exemptCash, deductions].every(money)
    || fx <= 0 || employeeSuper > 100 || employerSuper > 100 || !Number.isInteger(dependants) || dependants < 0 || dependants > 3
    || !['annual','monthly','fortnightly'].includes(period) || !['resident','nonResident'].includes(residency)
    || !['annual','fortnightly'].includes(basis)) return null;
  const entered = amount * annualFactors[period] * fx;
  const baseSalary = packageIncludesEmployer ? entered / (1 + employerSuper / 100) : entered;
  const grossCash = baseSalary + taxableCash;
  const taxableIncome = grossCash + taxableNonCash;
  const employeeContribution = baseSalary * employeeSuper / 100;
  const employerContribution = baseSalary * employerSuper / 100;
  const factor = basis === 'fortnightly' ? 26 : 1;
  const slabs = taxBreakdown(taxableIncome / factor, residency, basis, declaration);
  const grossTax = slabs.reduce((sum, s) => sum + s.tax, 0);
  const credit = dependantCredit(grossTax, dependants, residency, declaration, basis);
  const periodTax = round(Math.max(0, grossTax - credit));
  const annualTax = periodTax * factor;
  const annualNet = grossCash + exemptCash - annualTax - employeeContribution - deductions;
  const totalPackage = grossCash + exemptCash + taxableNonCash + employerContribution;
  return { baseSalary, grossCash, taxableIncome, annualTax, grossTax: grossTax * factor, credit: credit * factor,
    employeeContribution, employerContribution, annualNet, monthlyNet: annualNet / 12,
    fortnightlyNet: annualNet / 26, totalPackage, slabs, effectiveRate: taxableIncome ? annualTax / taxableIncome * 100 : 0 };
}
export type SalaryResult = NonNullable<ReturnType<typeof calculate>>;
export function reverseSalary(targetMonthly: number, settings: SalaryInput): number | null {
  if (!money(targetMonthly) || settings.employeeSuper >= 58 || settings.fx <= 0) return null;
  const value = (amount: number) => calculate({...settings, amount, period: 'annual', fx: 1})?.monthlyNet ?? -Infinity;
  if (value(0) >= targetMonthly) return 0;
  let low = 0, high = Math.max(1, targetMonthly * 24);
  while (high < 1e12 && value(high) < targetMonthly) high *= 2;
  if (high > 1e12 || value(high) < targetMonthly) return null;
  for (let i = 0; i < 70; i++) {
    const mid = (low + high) / 2;
    if (value(mid) >= targetMonthly) high = mid; else low = mid;
  }
  return Math.ceil(high * 100) / 100;
}
