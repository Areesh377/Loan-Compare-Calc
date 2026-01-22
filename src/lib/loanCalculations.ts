import { Fee, LoanConfig, LoanCalculation, ComparisonMetric } from '@/types/loan';

const ASSUMED_ANNUAL_INCOME = 80000; // For debt-to-income calculation

export function calculateCapitalizedFees(fees: Fee[], vehiclePrice: number): number {
  return fees
    .filter(fee => fee.type === 'CAP')
    .reduce((total, fee) => {
      const amount = fee.isPercentage ? (vehiclePrice * fee.amount) / 100 : fee.amount;
      return total + amount;
    }, 0);
}

export function calculateUpfrontFees(fees: Fee[]): number {
  return 0;
}

export function calculateMonthlyFees(fees: Fee[]): number {
  return fees
    .filter(fee => fee.type === 'MONTHLY')
    .reduce((total, fee) => total + fee.amount, 0);
}

export function calculateMonthlyPayment(
  principal: number,
  annualRate: number,
  termMonths: number
): number {
  if (termMonths <= 0) return 0;
  if (annualRate === 0) return principal / termMonths;
  
  const monthlyRate = annualRate / 100 / 12;
  const payment = (principal * monthlyRate * Math.pow(1 + monthlyRate, termMonths)) / 
                  (Math.pow(1 + monthlyRate, termMonths) - 1);
  
  return isNaN(payment) || !isFinite(payment) ? 0 : payment;
}

export function calculateEffectiveAPR(
  totalPayments: number,
  principal: number,
  termMonths: number
): number {
  if (principal <= 0 || termMonths <= 0) return 0;
  
  const totalInterest = totalPayments - principal;
  const years = termMonths / 12;
  
  // Simple APR calculation: (Total Interest / Principal / Years) * 100
  const apr = (totalInterest / principal / years) * 100;
  return isNaN(apr) || !isFinite(apr) ? 0 : Math.max(0, apr);
}

export function calculateLoan(config: LoanConfig): LoanCalculation {
  const capitalizedFees = calculateCapitalizedFees(config.fees, config.vehiclePrice);
  const upfrontFees = calculateUpfrontFees(config.fees);
  const monthlyFees = calculateMonthlyFees(config.fees);
  
  const loanAmountWithFees = config.vehiclePrice + capitalizedFees;
  
  // If manual override is set, use it as the base monthly payment (before adding monthly fees)
  const baseMonthlyPayment = config.manualQuoteOverride !== null && config.manualQuoteOverride > 0
    ? config.manualQuoteOverride
    : calculateMonthlyPayment(loanAmountWithFees, config.baseRate, config.termMonths);
  
  const monthlyPayment = baseMonthlyPayment + monthlyFees;
  
  const totalCost = monthlyPayment * config.termMonths + upfrontFees;
  const totalInterest = Math.max(0, totalCost - config.vehiclePrice - capitalizedFees);
  
  const effectiveAPR = calculateEffectiveAPR(totalCost, config.vehiclePrice, config.termMonths);
  
  const annualPayments = monthlyPayment * 12;
  const debtToIncome = (annualPayments / ASSUMED_ANNUAL_INCOME) * 100;
  
  return {
    monthlyPayment,
    totalCost,
    effectiveAPR,
    capitalizedFees,
    upfrontFees,
    totalInterest,
    loanAmountWithFees,
    debtToIncome,
  };
}

export function compareLoans(
  configA: LoanConfig,
  configB: LoanConfig,
  calcA: LoanCalculation,
  calcB: LoanCalculation
): ComparisonMetric[] {
  return [
    {
      label: 'Loan Amount (Inc. Cap Fees)',
      valueA: calcA.loanAmountWithFees,
      valueB: calcB.loanAmountWithFees,
      difference: calcA.loanAmountWithFees - calcB.loanAmountWithFees,
      highlightWinner: false,
    },
    {
      label: 'Interest Paid',
      valueA: calcA.totalInterest,
      valueB: calcB.totalInterest,
      difference: calcA.totalInterest - calcB.totalInterest,
      highlightWinner: true,
    },
    {
      label: 'Total Fees Paid',
      valueA: calcA.capitalizedFees + calcA.upfrontFees,
      valueB: calcB.capitalizedFees + calcB.upfrontFees,
      difference: (calcA.capitalizedFees + calcA.upfrontFees) - (calcB.capitalizedFees + calcB.upfrontFees),
      highlightWinner: true,
    },
    {
      label: 'Net Cost (Interest + Fees)',
      valueA: calcA.totalInterest + calcA.capitalizedFees,
      valueB: calcB.totalInterest + calcB.capitalizedFees,
      difference: (calcA.totalInterest + calcA.capitalizedFees) - (calcB.totalInterest + calcB.capitalizedFees),
      highlightWinner: true,
    },
  ];
}

export function generateVerdict(
  configA: LoanConfig,
  configB: LoanConfig,
  calcA: LoanCalculation,
  calcB: LoanCalculation
): { winner: string; savings: number; message: string } {
  const netCostA = calcA.totalInterest + calcA.capitalizedFees;
  const netCostB = calcB.totalInterest + calcB.capitalizedFees;
  
  const savings = Math.abs(netCostA - netCostB);
  const winner = netCostA < netCostB ? configA.lender : configB.lender;
  
  return {
    winner,
    savings,
    message: `Based on current settings (including fees), **${winner}** is the more cost-effective option, saving you **$${savings.toFixed(2)}** over the life of the loan.`,
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatPercentage(value: number): string {
  return `${value.toFixed(2)}%`;
}
