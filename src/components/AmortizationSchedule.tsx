import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { LoanConfig } from '@/types/loan';
import { AmortizationRow, calculateAmortizationSchedule } from '@/lib/amortization';
import { formatCurrency } from '@/lib/loanCalculations';
import { cn } from '@/lib/utils';

interface AmortizationScheduleProps {
  configA: LoanConfig;
  configB: LoanConfig;
}

export function AmortizationSchedule({ configA, configB }: AmortizationScheduleProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'A' | 'B'>('A');
  
  const scheduleA = calculateAmortizationSchedule(configA);
  const scheduleB = calculateAmortizationSchedule(configB);
  
  const activeSchedule = activeTab === 'A' ? scheduleA : scheduleB;
  const activeConfig = activeTab === 'A' ? configA : configB;
  
  const displayedRows = isExpanded ? activeSchedule : activeSchedule.slice(0, 12);
  
  return (
    <div className="loan-card animate-fade-in">
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Amortization Schedule</h3>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('A')}
              className={cn(
                'px-4 py-2 text-sm font-medium rounded-lg transition-colors',
                activeTab === 'A' 
                  ? 'bg-primary text-primary-foreground' 
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              )}
            >
              {configA.lender}
            </button>
            <button
              onClick={() => setActiveTab('B')}
              className={cn(
                'px-4 py-2 text-sm font-medium rounded-lg transition-colors',
                activeTab === 'B' 
                  ? 'bg-success text-white' 
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              )}
            >
              {configB.lender}
            </button>
          </div>
        </div>
        
        {/* Summary Stats */}
        <div className="grid grid-cols-4 gap-4 mb-4 p-4 bg-muted/50 rounded-lg">
          <div>
            <p className="text-xs text-muted-foreground">Principal</p>
            <p className="font-semibold">{formatCurrency(activeConfig.vehiclePrice)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total Interest</p>
            <p className="font-semibold">{formatCurrency(activeSchedule[activeSchedule.length - 1]?.cumulativeInterest || 0)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total Fees</p>
            <p className="font-semibold">{formatCurrency(activeSchedule[activeSchedule.length - 1]?.cumulativeFees || 0)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total Payments</p>
            <p className="font-semibold">
              {formatCurrency(
                (activeSchedule[activeSchedule.length - 1]?.cumulativePrincipal || 0) +
                (activeSchedule[activeSchedule.length - 1]?.cumulativeInterest || 0) +
                (activeSchedule[activeSchedule.length - 1]?.cumulativeFees || 0)
              )}
            </p>
          </div>
        </div>
        
        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-2 font-medium text-muted-foreground">Month</th>
                <th className="text-right py-3 px-2 font-medium text-muted-foreground">Payment</th>
                <th className="text-right py-3 px-2 font-medium text-muted-foreground">Principal</th>
                <th className="text-right py-3 px-2 font-medium text-muted-foreground">Interest</th>
                <th className="text-right py-3 px-2 font-medium text-muted-foreground">Fees</th>
                <th className="text-right py-3 px-2 font-medium text-muted-foreground">Balance</th>
              </tr>
            </thead>
            <tbody>
              {displayedRows.map((row) => (
                <tr key={row.month} className="border-b border-border/50 hover:bg-muted/30">
                  <td className="py-2 px-2 font-medium">{row.month}</td>
                  <td className="py-2 px-2 text-right">{formatCurrency(row.totalPayment)}</td>
                  <td className="py-2 px-2 text-right text-success">{formatCurrency(row.principal)}</td>
                  <td className="py-2 px-2 text-right text-destructive">{formatCurrency(row.interest)}</td>
                  <td className="py-2 px-2 text-right text-warning">{formatCurrency(row.monthlyFees)}</td>
                  <td className="py-2 px-2 text-right font-medium">{formatCurrency(row.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {activeSchedule.length > 12 && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full mt-4 py-2 flex items-center justify-center gap-2 text-sm text-primary hover:bg-muted/50 rounded-lg transition-colors"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="h-4 w-4" />
                Show Less
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                Show All {activeSchedule.length} Months
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
