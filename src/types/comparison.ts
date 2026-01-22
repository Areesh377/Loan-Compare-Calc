import { LoanConfig } from './loan';

export interface SavedComparison {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  loan_a: LoanConfig;
  loan_b: LoanConfig;
  tags: string[];
  synced_to_drive: boolean;
  drive_file_id: string | null;
}

export interface ComparisonFormData {
  name: string;
  tags: string[];
}
