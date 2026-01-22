import { LoanConfig } from '@/types/loan';
import { EarlyExitAnalysis as EarlyExitAnalysisType, calculateAmortizationSchedule, calculateEarlyExitAnalysis } from '@/lib/amortization';
import { formatCurrency } from '@/lib/loanCalculations';
import { cn } from '@/lib/utils';
import { TrendingDown, TrendingUp, AlertTriangle } from 'lucide-react';

interface EarlyExitAnalysisProps {
  configA: LoanConfig;
  configB: LoanConfig;
}

export function EarlyExitAnalysis({ configA, configB }: EarlyExitAnalysisProps) {
  const scheduleA = calculateAmortizationSchedule(configA);
  const scheduleB = calculateAmortizationSchedule(configB);
  const analyses = calculateEarlyExitAnalysis(configA, configB, scheduleA, scheduleB);
  
  // Filter to only show milestones within both loan terms
  const validAnalyses = analyses.filter(
    a => a.month <= Math.min(configA.termMonths, configB.termMonths)
  );
  
  if (validAnalyses.length === 0) {
    return null;
  }
  
  return (
    <div className="loan-card animate-fade-in">
      <div className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="h-5 w-5 text-warning" />
          <h3 className="text-lg font-semibold">Early Exit Impact Analysis</h3>
        </div>
        
        <p className="text-sm text-muted-foreground mb-4">
          Compare the total cost if you exit the loan early at different milestones. Includes all fees, interest paid, and exit penalties.
        </p>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-2 font-medium text-muted-foreground">Exit Month</th>
                <th className="text-right py-3 px-2 font-medium text-muted-foreground">{configA.lender} Cost</th>
                <th className="text-right py-3 px-2 font-medium text-muted-foreground">{configB.lender} Cost</th>
                <th className="text-right py-3 px-2 font-medium text-muted-foreground">Difference</th>
                <th className="text-left py-3 px-2 font-medium text-muted-foreground">Winner</th>
              </tr>
            </thead>
            <tbody>
              {validAnalyses.map((analysis) => {
                const aWins = analysis.loanA.totalCostToExit < analysis.loanB.totalCostToExit;
                
                return (
                  <tr key={analysis.month} className="border-b border-border/50 hover:bg-muted/30">
                    <td className="py-3 px-2 font-medium">
                      Month {analysis.month}
                      <span className="text-xs text-muted-foreground ml-1">
                        ({(analysis.month / 12).toFixed(1)} yrs)
                      </span>
                    </td>
                    <td className={cn(
                      'py-3 px-2 text-right',
                      aWins && 'text-success font-medium'
                    )}>
                      {formatCurrency(analysis.loanA.totalCostToExit)}
                      {analysis.loanA.exitFee > 0 && (
                        <span className="block text-xs text-warning">
                          inc. {formatCurrency(analysis.loanA.exitFee)} exit fee
                        </span>
                      )}
                    </td>
                    <td className={cn(
                      'py-3 px-2 text-right',
                      !aWins && 'text-success font-medium'
                    )}>
                      {formatCurrency(analysis.loanB.totalCostToExit)}
                      {analysis.loanB.exitFee > 0 && (
                        <span className="block text-xs text-warning">
                          inc. {formatCurrency(analysis.loanB.exitFee)} exit fee
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-right">
                      <span className={cn(
                        'inline-flex items-center gap-1',
                        aWins ? 'text-success' : 'text-destructive'
                      )}>
                        {aWins ? (
                          <TrendingDown className="h-3 w-3" />
                        ) : (
                          <TrendingUp className="h-3 w-3" />
                        )}
                        {formatCurrency(analysis.savings)}
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <span className={cn(
                        'px-2 py-1 rounded text-xs font-medium',
                        aWins ? 'bg-primary/10 text-primary' : 'bg-success/10 text-success'
                      )}>
                        {analysis.winner}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        
        {/* Detailed Breakdown */}
        <div className="mt-6 grid md:grid-cols-2 gap-4">
          <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
            <h4 className="font-medium text-primary mb-2">{configA.lender} Exit Fees</h4>
            {configA.fees.filter(f => f.type === 'EXIT').length > 0 ? (
              <ul className="space-y-1 text-sm">
                {configA.fees.filter(f => f.type === 'EXIT').map(fee => (
                  <li key={fee.id} className="flex justify-between">
                    <span>{fee.name}</span>
                    <span className="font-medium">
                      {fee.isPercentage ? `${fee.amount}% of balance` : formatCurrency(fee.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No exit fees</p>
            )}
          </div>
          
          <div className="p-4 bg-success/5 rounded-lg border border-success/20">
            <h4 className="font-medium text-success mb-2">{configB.lender} Exit Fees</h4>
            {configB.fees.filter(f => f.type === 'EXIT').length > 0 ? (
              <ul className="space-y-1 text-sm">
                {configB.fees.filter(f => f.type === 'EXIT').map(fee => (
                  <li key={fee.id} className="flex justify-between">
                    <span>{fee.name}</span>
                    <span className="font-medium">
                      {fee.isPercentage ? `${fee.amount}% of balance` : formatCurrency(fee.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No exit fees</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
