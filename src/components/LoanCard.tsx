import { useState } from 'react';
import { Plus, X, ChevronDown } from 'lucide-react';
import { LoanConfig, LoanCalculation, Fee, FeeType } from '@/types/loan';
import { formatCurrency, formatPercentage } from '@/lib/loanCalculations';
import { cn } from '@/lib/utils';

interface LoanCardProps {
  config: LoanConfig;
  calculation: LoanCalculation;
  onConfigChange: (config: LoanConfig) => void;
}

const TERM_OPTIONS = [60, 84];
const FEE_TYPE_OPTIONS: { value: FeeType; label: string }[] = [
  { value: 'CAP', label: 'CAP' },
  { value: 'MONTHLY', label: 'MONTHLY' },
  { value: 'EXIT', label: 'EXIT' },
];

export function LoanCard({ config, calculation, onConfigChange }: LoanCardProps) {
  const [frequency, setFrequency] = useState<'Monthly' | 'Weekly'>('Monthly');
  
  const updateConfig = (updates: Partial<LoanConfig>) => {
    onConfigChange({ ...config, ...updates });
  };

  const updateFee = (feeId: string, updates: Partial<Fee>) => {
    const updatedFees = config.fees.map(fee => 
      fee.id === feeId ? { ...fee, ...updates } : fee
    );
    updateConfig({ fees: updatedFees });
  };

  const addFee = () => {
    const newFee: Fee = {
      id: crypto.randomUUID(),
      name: 'New Fee',
      amount: 0,
      isPercentage: false,
      type: 'CAP',
    };
    updateConfig({ fees: [...config.fees, newFee] });
  };

  const removeFee = (feeId: string) => {
    updateConfig({ fees: config.fees.filter(fee => fee.id !== feeId) });
  };

  const handleNumericInput = (value: string, setter: (val: number) => void) => {
    const parsed = parseFloat(value);
    if (!isNaN(parsed)) {
      setter(parsed);
    } else if (value === '') {
      setter(0);
    }
  };

  return (
    <div className="loan-card animate-fade-in">
      {/* Header stripe */}
      <div className={cn(
        'loan-card-header',
        config.headerColor === 'primary' ? 'loan-card-header-primary' : 'loan-card-header-success'
      )} />
      
      <div className="p-6 space-y-6">
        {/* Broker and Lender */}
        <div className="flex gap-8">
          <div>
            <p className="section-label">Broker / Source</p>
            <input
              type="text"
              value={config.brokerSource}
              onChange={(e) => updateConfig({ brokerSource: e.target.value })}
              className="font-semibold text-lg bg-transparent border-none outline-none focus:ring-0 p-0"
            />
          </div>
          <div>
            <p className="section-label">Lender</p>
            <input
              type="text"
              value={config.lender}
              onChange={(e) => updateConfig({ lender: e.target.value })}
              className="font-semibold text-lg bg-transparent border-none outline-none focus:ring-0 p-0"
            />
          </div>
        </div>

        {/* Monthly Cost Section */}
        <div className="bg-muted/50 rounded-lg p-4">
          <div className="flex justify-between items-start">
            <div>
              <p className="section-label text-primary">True Monthly Cost</p>
              <p className="metric-value">{formatCurrency(calculation.monthlyPayment)}</p>
            </div>
            <div className="text-right">
              <p className="section-label">Frequency</p>
              <button className="flex items-center gap-1 text-primary font-medium text-sm">
                {frequency}
                <ChevronDown className="h-4 w-4" />
              </button>
              <p className="text-xs text-muted-foreground mt-1">
                {formatCurrency(calculation.monthlyPayment)} / mo
              </p>
            </div>
          </div>
        </div>

        {/* Vehicle Price and Rate */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="section-label mb-2">Vehicle Price</p>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
              <input
                type="number"
                value={config.vehiclePrice || ''}
                onChange={(e) => handleNumericInput(e.target.value, (val) => updateConfig({ vehiclePrice: val }))}
                className="input-field w-full pl-7"
                min="0"
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between items-center mb-2">
              <p className="section-label">Base Rate</p>
              <button
                onClick={() => updateConfig({ isFixedRate: !config.isFixedRate })}
                className={cn(
                  'text-xs font-medium cursor-pointer hover:opacity-80',
                  config.isFixedRate ? 'text-primary' : 'text-success'
                )}
              >
                {config.isFixedRate ? 'Fixed' : 'Variable'}
              </button>
            </div>
            <div className="relative">
              <input
                type="number"
                step="0.01"
                value={config.baseRate || ''}
                onChange={(e) => handleNumericInput(e.target.value, (val) => updateConfig({ baseRate: val }))}
                className="input-field w-full pr-7"
                min="0"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">%</span>
            </div>
          </div>
        </div>

        {/* Term and Manual Override */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="section-label mb-2">Term (Months)</p>
            <div className="flex gap-2">
              {TERM_OPTIONS.map((term) => (
                <button
                  key={term}
                  onClick={() => updateConfig({ termMonths: term })}
                  className={cn(
                    'term-button',
                    config.termMonths === term ? 'term-button-active' : 'term-button-inactive'
                  )}
                >
                  {term}
                </button>
              ))}
              <input
                type="number"
                value={config.termMonths || ''}
                onChange={(e) => handleNumericInput(e.target.value, (val) => updateConfig({ termMonths: Math.max(1, val) }))}
                className="input-field w-16 text-center"
                min="1"
              />
            </div>
          </div>
          <div>
            <p className="section-label mb-2 text-warning">Manual Quote Override</p>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
              <input
                type="number"
                placeholder="Optional"
                value={config.manualQuoteOverride ?? ''}
                onChange={(e) => updateConfig({ 
                  manualQuoteOverride: e.target.value ? parseFloat(e.target.value) : null 
                })}
                className="input-field w-full pl-7 border-warning/50 focus:ring-warning"
                min="0"
              />
            </div>
          </div>
        </div>

        {/* Fee Breakdown */}
        <div className="border-t border-border pt-4">
          <div className="flex justify-between items-center mb-4">
            <p className="font-semibold text-sm uppercase tracking-wide">Fee Breakdown</p>
            <button
              onClick={addFee}
              className="flex items-center gap-1 text-primary text-sm font-medium hover:text-primary/80 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add Fee
            </button>
          </div>

          <div className="space-y-2">
            {config.fees.map((fee) => (
              <div key={fee.id} className="fee-row">
                <input
                  type="text"
                  value={fee.name}
                  onChange={(e) => updateFee(fee.id, { name: e.target.value })}
                  className="input-field flex-1 min-w-0"
                />
                <input
                  type="number"
                  value={fee.amount || ''}
                  onChange={(e) => updateFee(fee.id, { amount: parseFloat(e.target.value) || 0 })}
                  className="input-field w-20 text-right"
                  min="0"
                />
                <button
                  onClick={() => updateFee(fee.id, { isPercentage: !fee.isPercentage })}
                  className="w-8 h-9 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                >
                  {fee.isPercentage ? '%' : '$'}
                </button>
                <select
                  value={fee.type}
                  onChange={(e) => updateFee(fee.id, { type: e.target.value as FeeType })}
                  className="input-field w-24"
                >
                  {FEE_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <button
                  onClick={() => removeFee(fee.id)}
                  className="p-2 text-muted-foreground hover:text-destructive transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Fee Totals */}
          <div className="mt-4 pt-4 border-t border-border/50 space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Capitalized (Added to Loan)</span>
              <span className="font-medium">{formatCurrency(calculation.capitalizedFees)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Upfront (Out of Pocket)</span>
              <span className="font-medium">{formatCurrency(calculation.upfrontFees)}</span>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="bg-muted/50 rounded-lg p-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Total Cost</p>
              <p className="text-xl font-bold">{formatCurrency(calculation.totalCost)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Effective APR</p>
              <p className="text-xl font-bold">{formatPercentage(calculation.effectiveAPR)}</p>
            </div>
          </div>
          
          <div className="mt-3 flex items-center gap-2">
            <span className={cn(
              'status-dot',
              calculation.debtToIncome < 10 ? 'status-dot-success' : 'status-dot-warning'
            )} />
            <span className="text-sm">
              Debt-to-Income: <span className="font-medium">{formatPercentage(calculation.debtToIncome)}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
