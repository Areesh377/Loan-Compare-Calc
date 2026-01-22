import { ComparisonMetric, LoanConfig } from '@/types/loan';
import { formatCurrency } from '@/lib/loanCalculations';
import { cn } from '@/lib/utils';

interface ComparisonTableProps {
  metrics: ComparisonMetric[];
  configA: LoanConfig;
  configB: LoanConfig;
}

export function ComparisonTable({ metrics, configA, configB }: ComparisonTableProps) {
  return (
    <div className="loan-card animate-fade-in">
      <div className="p-6">
        <h2 className="text-lg font-semibold mb-4">Side-by-Side Analysis</h2>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 pr-4 font-semibold text-sm">Metric</th>
                <th className="text-right py-3 px-4 font-semibold text-sm text-primary">
                  {configA.brokerSource}
                </th>
                <th className="text-right py-3 px-4 font-semibold text-sm text-success">
                  {configB.brokerSource}
                </th>
                <th className="text-right py-3 pl-4 font-semibold text-sm">Difference</th>
              </tr>
            </thead>
            <tbody>
              {metrics.map((metric, index) => {
                const aWins = metric.difference > 0;
                const bWins = metric.difference < 0;
                const savings = Math.abs(metric.difference);
                
                return (
                  <tr key={index} className="border-b border-border/50 last:border-0">
                    <td className="py-3 pr-4 text-sm text-muted-foreground">
                      {metric.label}
                    </td>
                    <td className={cn(
                      'py-3 px-4 text-right text-sm font-medium',
                      metric.highlightWinner && aWins ? 'text-destructive' : '',
                      metric.highlightWinner && bWins ? 'text-success' : ''
                    )}>
                      {formatCurrency(metric.valueA)}
                    </td>
                    <td className={cn(
                      'py-3 px-4 text-right text-sm font-medium',
                      metric.highlightWinner && bWins ? 'text-destructive' : '',
                      metric.highlightWinner && aWins ? 'text-success' : ''
                    )}>
                      {formatCurrency(metric.valueB)}
                    </td>
                    <td className="py-3 pl-4 text-right text-sm">
                      {metric.highlightWinner && savings > 0 ? (
                        <span className="text-success font-medium">
                          {bWins ? configB.lender[0] : configA.lender[0]} saves {formatCurrency(savings)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          {formatCurrency(savings)}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
