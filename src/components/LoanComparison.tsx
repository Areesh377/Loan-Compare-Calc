import { useState, useMemo, useCallback } from 'react';
import { FileDown, Save, FolderOpen, Cloud } from 'lucide-react';
import { LoanCard } from './LoanCard';
import { ComparisonTable } from './ComparisonTable';
import { EnhancedAnalystVerdict } from './EnhancedAnalystVerdict';
import { AmortizationSchedule } from './AmortizationSchedule';
import { EarlyExitAnalysis } from './EarlyExitAnalysis';
import { SaveDialog } from './SaveDialog';
import { SavedComparisonsList } from './SavedComparisonsList';
import { LoanConfig } from '@/types/loan';
import { calculateLoan, compareLoans } from '@/lib/loanCalculations';
import { exportToPDF } from '@/lib/pdfExport';
import { saveComparison } from '@/lib/comparisonStorage';
import { toast } from 'sonner';

const DEFAULT_LOAN_A: LoanConfig = {
  id: 'loan-a',
  brokerSource: 'AllCredit',
  lender: 'Liberty',
  vehiclePrice: 30000,
  baseRate: 6.60,
  isFixedRate: true,
  termMonths: 60,
  manualQuoteOverride: null,
  fees: [
    { id: '1', name: 'Origination', amount: 1495, isPercentage: false, type: 'CAP' },
    { id: '2', name: 'PPSR', amount: 9.95, isPercentage: false, type: 'CAP' },
    { id: '3', name: 'Est. Fee', amount: 595, isPercentage: false, type: 'CAP' },
    { id: '4', name: 'Acct Keeping', amount: 15, isPercentage: false, type: 'MONTHLY' },
    { id: '5', name: 'Early Exit', amount: 5, isPercentage: true, type: 'EXIT' },
  ],
  headerColor: 'primary',
};

const DEFAULT_LOAN_B: LoanConfig = {
  id: 'loan-b',
  brokerSource: 'Firstmac',
  lender: 'Firstmac',
  vehiclePrice: 30000,
  baseRate: 6.99,
  isFixedRate: false,
  termMonths: 84,
  manualQuoteOverride: 1027,
  fees: [
    { id: '6', name: 'Lender Fee', amount: 0, isPercentage: false, type: 'CAP' },
  ],
  headerColor: 'success',
};

export function LoanComparison() {
  const [loanA, setLoanA] = useState<LoanConfig>(DEFAULT_LOAN_A);
  const [loanB, setLoanB] = useState<LoanConfig>(DEFAULT_LOAN_B);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [loadDialogOpen, setLoadDialogOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const calcA = useMemo(() => calculateLoan(loanA), [loanA]);
  const calcB = useMemo(() => calculateLoan(loanB), [loanB]);

  const comparisonMetrics = useMemo(
    () => compareLoans(loanA, loanB, calcA, calcB),
    [loanA, loanB, calcA, calcB]
  );

  const handleExportPDF = useCallback(async () => {
    setIsExporting(true);
    try {
      await exportToPDF({
        configA: loanA,
        configB: loanB,
        calcA,
        calcB,
      });
      toast.success('PDF exported successfully');
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Failed to export PDF');
    } finally {
      setIsExporting(false);
    }
  }, [loanA, loanB, calcA, calcB]);

  const handleSave = useCallback(async (name: string, tags: string[]) => {
    try {
      await saveComparison(name, loanA, loanB, tags);
      toast.success('Comparison saved successfully');
    } catch (error) {
      console.error('Save failed:', error);
      toast.error('Failed to save comparison');
      throw error;
    }
  }, [loanA, loanB]);

  const handleLoad = useCallback((loadedLoanA: LoanConfig, loadedLoanB: LoanConfig) => {
    setLoanA(loadedLoanA);
    setLoanB(loadedLoanB);
    toast.success('Comparison loaded successfully');
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-7xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Loan Comparison Calculator</h1>
            <p className="text-muted-foreground mt-1">
              Compare loan options side-by-side to find the best deal
            </p>
          </div>
          
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setLoadDialogOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors text-sm font-medium"
            >
              <FolderOpen className="h-4 w-4" />
              Load
            </button>
            <button
              onClick={() => setSaveDialogOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors text-sm font-medium"
            >
              <Save className="h-4 w-4" />
              Save
            </button>
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg transition-colors text-sm font-medium disabled:opacity-50"
            >
              <FileDown className="h-4 w-4" />
              {isExporting ? 'Exporting...' : 'Export PDF'}
            </button>
          </div>
        </div>

        {/* Loan Cards */}
        <div className="grid lg:grid-cols-2 gap-6 mb-8">
          <LoanCard 
            config={loanA} 
            calculation={calcA} 
            onConfigChange={setLoanA} 
          />
          <LoanCard 
            config={loanB} 
            calculation={calcB} 
            onConfigChange={setLoanB} 
          />
        </div>

        {/* Comparison Analysis */}
        <div className="space-y-6">
          <ComparisonTable 
            metrics={comparisonMetrics} 
            configA={loanA} 
            configB={loanB} 
          />
          
          {/* Early Exit Analysis */}
          <EarlyExitAnalysis 
            configA={loanA} 
            configB={loanB} 
          />
          
          {/* Enhanced Analyst Verdict */}
          <EnhancedAnalystVerdict 
            configA={loanA}
            configB={loanB}
            calcA={calcA}
            calcB={calcB}
          />
          
          {/* Amortization Schedule */}
          <AmortizationSchedule 
            configA={loanA} 
            configB={loanB} 
          />
        </div>
        
        {/* Dialogs */}
        <SaveDialog
          isOpen={saveDialogOpen}
          onClose={() => setSaveDialogOpen(false)}
          onSave={handleSave}
        />
        
        <SavedComparisonsList
          isOpen={loadDialogOpen}
          onClose={() => setLoadDialogOpen(false)}
          onLoad={handleLoad}
        />
      </div>
    </div>
  );
}
