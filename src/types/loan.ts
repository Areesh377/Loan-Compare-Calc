export type FeeType = 'CAP' | 'MONTHLY' | 'EXIT';

export interface Fee {
  id: string;
  name: string;
  amount: number;
  isPercentage: boolean;
  type: FeeType;
}

export interface LoanConfig {
  id: string;
  brokerSource: string;
  lender: string;
  vehiclePrice: number;
  baseRate: number;
  isFixedRate: boolean;
  termMonths: number;
  manualQuoteOverride: number | null;
  fees: Fee[];
  headerColor: 'primary' | 'success';
}

export interface LoanCalculation {
  monthlyPayment: number;
  totalCost: number;
  effectiveAPR: number;
  capitalizedFees: number;
  upfrontFees: number;
  totalInterest: number;
  loanAmountWithFees: number;
  debtToIncome: number;
}

export interface ComparisonMetric {
  label: string;
  valueA: number;
  valueB: number;
  difference: number;
  highlightWinner: boolean;
}
