import { LoanConfig, Fee } from '@/types/loan';

export interface AmortizationRow {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  monthlyFees: number;
  totalPayment: number;
  balance: number;
  cumulativeInterest: number;
  cumulativePrincipal: number;
  cumulativeFees: number;
}

export interface EarlyExitAnalysis {
  month: number;
  loanA: {
    totalPaid: number;
    principalPaid: number;
    interestPaid: number;
    feesPaid: number;
    remainingBalance: number;
    exitFee: number;
    totalCostToExit: number;
  };
  loanB: {
    totalPaid: number;
    principalPaid: number;
    interestPaid: number;
    feesPaid: number;
    remainingBalance: number;
    exitFee: number;
    totalCostToExit: number;
  };
  savings: number;
  winner: string;
}

export function calculateAmortizationSchedule(config: LoanConfig): AmortizationRow[] {
  const schedule: AmortizationRow[] = [];
  
  // Calculate capitalized fees
  const capitalizedFees = config.fees
    .filter(fee => fee.type === 'CAP')
    .reduce((total, fee) => {
      const amount = fee.isPercentage ? (config.vehiclePrice * fee.amount) / 100 : fee.amount;
      return total + amount;
    }, 0);
  
  // Calculate monthly fees
  const monthlyFees = config.fees
    .filter(fee => fee.type === 'MONTHLY')
    .reduce((total, fee) => total + fee.amount, 0);
  
  const principal = config.vehiclePrice + capitalizedFees;
  const monthlyRate = config.baseRate / 100 / 12;
  const termMonths = config.termMonths;
  
  // Calculate base monthly payment using amortization formula
  let baseMonthlyPayment: number;
  if (config.manualQuoteOverride !== null && config.manualQuoteOverride > 0) {
    baseMonthlyPayment = config.manualQuoteOverride;
  } else if (monthlyRate === 0) {
    baseMonthlyPayment = principal / termMonths;
  } else {
    baseMonthlyPayment = (principal * monthlyRate * Math.pow(1 + monthlyRate, termMonths)) / 
                         (Math.pow(1 + monthlyRate, termMonths) - 1);
  }
  
  let balance = principal;
  let cumulativeInterest = 0;
  let cumulativePrincipal = 0;
  let cumulativeFees = capitalizedFees; // Start with capitalized fees
  
  for (let month = 1; month <= termMonths; month++) {
    const interestPayment = balance * monthlyRate;
    const principalPayment = baseMonthlyPayment - interestPayment;
    const totalPayment = baseMonthlyPayment + monthlyFees;
    
    balance = Math.max(0, balance - principalPayment);
    cumulativeInterest += interestPayment;
    cumulativePrincipal += principalPayment;
    cumulativeFees += monthlyFees;
    
    schedule.push({
      month,
      payment: baseMonthlyPayment,
      principal: principalPayment,
      interest: interestPayment,
      monthlyFees,
      totalPayment,
      balance,
      cumulativeInterest,
      cumulativePrincipal,
      cumulativeFees,
    });
  }
  
  return schedule;
}

export function calculateExitFee(config: LoanConfig, remainingBalance: number): number {
  const exitFees = config.fees.filter(fee => fee.type === 'EXIT');
  
  return exitFees.reduce((total, fee) => {
    if (fee.isPercentage) {
      return total + (remainingBalance * fee.amount) / 100;
    }
    return total + fee.amount;
  }, 0);
}

export function calculateEarlyExitAnalysis(
  configA: LoanConfig,
  configB: LoanConfig,
  scheduleA: AmortizationRow[],
  scheduleB: AmortizationRow[]
): EarlyExitAnalysis[] {
  const milestones = [12, 24, 36, 48, 60];
  const analyses: EarlyExitAnalysis[] = [];
  
  for (const month of milestones) {
    const rowA = scheduleA[month - 1];
    const rowB = scheduleB[month - 1];
    
    if (!rowA || !rowB) continue;
    
    const exitFeeA = calculateExitFee(configA, rowA.balance);
    const exitFeeB = calculateExitFee(configB, rowB.balance);
    
    const totalCostA = rowA.cumulativeInterest + rowA.cumulativeFees + exitFeeA;
    const totalCostB = rowB.cumulativeInterest + rowB.cumulativeFees + exitFeeB;
    
    const savings = Math.abs(totalCostA - totalCostB);
    const winner = totalCostA < totalCostB ? configA.lender : configB.lender;
    
    analyses.push({
      month,
      loanA: {
        totalPaid: rowA.cumulativePrincipal + rowA.cumulativeInterest + rowA.cumulativeFees,
        principalPaid: rowA.cumulativePrincipal,
        interestPaid: rowA.cumulativeInterest,
        feesPaid: rowA.cumulativeFees,
        remainingBalance: rowA.balance,
        exitFee: exitFeeA,
        totalCostToExit: totalCostA,
      },
      loanB: {
        totalPaid: rowB.cumulativePrincipal + rowB.cumulativeInterest + rowB.cumulativeFees,
        principalPaid: rowB.cumulativePrincipal,
        interestPaid: rowB.cumulativeInterest,
        feesPaid: rowB.cumulativeFees,
        remainingBalance: rowB.balance,
        exitFee: exitFeeB,
        totalCostToExit: totalCostB,
      },
      savings,
      winner,
    });
  }
  
  return analyses;
}
