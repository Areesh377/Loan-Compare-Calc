import { AlertCircle, TrendingDown, Info } from 'lucide-react';
import { LoanConfig, LoanCalculation } from '@/types/loan';
import { calculateAmortizationSchedule, calculateEarlyExitAnalysis } from '@/lib/amortization';
import { formatCurrency } from '@/lib/loanCalculations';

interface EnhancedAnalystVerdictProps {
  configA: LoanConfig;
  configB: LoanConfig;
  calcA: LoanCalculation;
  calcB: LoanCalculation;
}

export function EnhancedAnalystVerdict({ configA, configB, calcA, calcB }: EnhancedAnalystVerdictProps) {
  const netCostA = calcA.totalInterest + calcA.capitalizedFees;
  const netCostB = calcB.totalInterest + calcB.capitalizedFees;
  
  const savings = Math.abs(netCostA - netCostB);
  const winner = netCostA < netCostB ? configA.lender : configB.lender;
  const loser = netCostA < netCostB ? configB.lender : configA.lender;
  
  // Calculate early exit scenarios
  const scheduleA = calculateAmortizationSchedule(configA);
  const scheduleB = calculateAmortizationSchedule(configB);
  const earlyExitAnalyses = calculateEarlyExitAnalysis(configA, configB, scheduleA, scheduleB);
  
  // Find crossover point (if any) where winner changes
  const crossoverPoint = earlyExitAnalyses.find((analysis, index) => {
    if (index === 0) return false;
    return analysis.winner !== earlyExitAnalyses[index - 1].winner;
  });
  
  // Check if there are exit fees
  const hasExitFeesA = configA.fees.some(f => f.type === 'EXIT');
  const hasExitFeesB = configB.fees.some(f => f.type === 'EXIT');
  
  // Calculate monthly payment difference
  const monthlyDiff = Math.abs(calcA.monthlyPayment - calcB.monthlyPayment);
  const cheaperMonthly = calcA.monthlyPayment < calcB.monthlyPayment ? configA.lender : configB.lender;
  
  // Term difference analysis
  const termDiff = Math.abs(configA.termMonths - configB.termMonths);
  const shorterTerm = configA.termMonths < configB.termMonths ? configA : configB;
  const longerTerm = configA.termMonths < configB.termMonths ? configB : configA;
  
  return (
    <div className="loan-card animate-fade-in">
      <div className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <AlertCircle className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Analyst Verdict</h3>
        </div>
        
        {/* Main Verdict */}
        <div className="p-4 bg-success/10 border border-success/20 rounded-lg mb-4">
          <div className="flex items-start gap-3">
            <TrendingDown className="h-5 w-5 text-success mt-0.5" />
            <div>
              <p className="font-medium text-success">
                {winner} saves you {formatCurrency(savings)} over the full loan term
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Based on total interest ({formatCurrency(netCostA < netCostB ? calcA.totalInterest : calcB.totalInterest)}) 
                plus all capitalized fees ({formatCurrency(netCostA < netCostB ? calcA.capitalizedFees : calcB.capitalizedFees)})
              </p>
            </div>
          </div>
        </div>
        
        {/* Detailed Analysis */}
        <div className="space-y-4">
          {/* Monthly Payment Analysis */}
          <div className="p-3 bg-muted/50 rounded-lg">
            <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
              <Info className="h-4 w-4 text-primary" />
              Monthly Cash Flow
            </h4>
            <p className="text-sm">
              <strong>{cheaperMonthly}</strong> has a lower monthly payment by{' '}
              <strong>{formatCurrency(monthlyDiff)}/mo</strong>.
              {cheaperMonthly !== winner && (
                <span className="text-warning">
                  {' '}However, this doesn't account for the total cost over the loan term.
                </span>
              )}
            </p>
          </div>
          
          {/* Term Difference */}
          {termDiff > 0 && (
            <div className="p-3 bg-muted/50 rounded-lg">
              <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
                <Info className="h-4 w-4 text-primary" />
                Term Comparison
              </h4>
              <p className="text-sm">
                <strong>{shorterTerm.lender}</strong> has a {termDiff}-month shorter term 
                ({shorterTerm.termMonths} vs {longerTerm.termMonths} months).
                {' '}Shorter terms typically mean higher monthly payments but less total interest paid.
              </p>
            </div>
          )}
          
          {/* Early Exit Analysis */}
          {(hasExitFeesA || hasExitFeesB) && (
            <div className="p-3 bg-warning/10 border border-warning/20 rounded-lg">
              <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-warning" />
                Early Exit Warning
              </h4>
              <div className="text-sm space-y-2">
                {hasExitFeesA && (
                  <p>
                    <strong>{configA.lender}</strong> charges early exit fees:{' '}
                    {configA.fees.filter(f => f.type === 'EXIT').map(f => 
                      f.isPercentage ? `${f.amount}% of remaining balance` : formatCurrency(f.amount)
                    ).join(', ')}
                  </p>
                )}
                {hasExitFeesB && (
                  <p>
                    <strong>{configB.lender}</strong> charges early exit fees:{' '}
                    {configB.fees.filter(f => f.type === 'EXIT').map(f => 
                      f.isPercentage ? `${f.amount}% of remaining balance` : formatCurrency(f.amount)
                    ).join(', ')}
                  </p>
                )}
                
                {crossoverPoint && (
                  <p className="mt-2 text-warning font-medium">
                    ⚠️ If you exit at month {crossoverPoint.month}, {crossoverPoint.winner} becomes the better option.
                  </p>
                )}
              </div>
            </div>
          )}
          
          {/* Early Exit Summary Table */}
          {earlyExitAnalyses.length > 0 && (
            <div className="p-3 bg-muted/50 rounded-lg">
              <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                <Info className="h-4 w-4 text-primary" />
                Exit Scenario Summary
              </h4>
              <div className="grid grid-cols-3 gap-2 text-sm">
                {earlyExitAnalyses.slice(0, 3).map(analysis => (
                  <div key={analysis.month} className="text-center p-2 bg-background rounded">
                    <p className="text-xs text-muted-foreground">Month {analysis.month}</p>
                    <p className="font-medium text-success">{analysis.winner}</p>
                    <p className="text-xs">saves {formatCurrency(analysis.savings)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Rate Type Warning */}
          {configA.isFixedRate !== configB.isFixedRate && (
            <div className="p-3 bg-primary/10 border border-primary/20 rounded-lg">
              <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
                <Info className="h-4 w-4 text-primary" />
                Rate Type Consideration
              </h4>
              <p className="text-sm">
                <strong>{configA.isFixedRate ? configA.lender : configB.lender}</strong> offers a fixed rate, 
                while <strong>{!configA.isFixedRate ? configA.lender : configB.lender}</strong> offers a variable rate.
                {' '}Variable rates may change over time, affecting your total cost.
              </p>
            </div>
          )}
        </div>
        
        {/* Final Recommendation */}
        <div className="mt-4 pt-4 border-t border-border">
          <p className="text-sm text-muted-foreground">
            <strong>Recommendation:</strong> If you plan to keep the loan for the full term, 
            <strong className="text-success"> {winner}</strong> is the better choice.
            {crossoverPoint && (
              <span>
                {' '}However, if you might refinance or pay off early before month {crossoverPoint.month}, 
                consider <strong>{earlyExitAnalyses[0]?.winner}</strong> instead.
              </span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
