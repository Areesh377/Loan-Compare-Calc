import { supabase } from '@/integrations/supabase/client';
import { LoanConfig } from '@/types/loan';
import { Json } from '@/integrations/supabase/types';

export async function saveComparison(
  name: string,
  loanA: LoanConfig,
  loanB: LoanConfig,
  tags: string[]
): Promise<string> {
  const { data, error } = await supabase
    .from('saved_comparisons')
    .insert({
      name,
      loan_a: loanA as unknown as Json,
      loan_b: loanB as unknown as Json,
      tags,
    })
    .select('id')
    .single();
  
  if (error) throw error;
  return data.id;
}

export async function updateComparison(
  id: string,
  name: string,
  loanA: LoanConfig,
  loanB: LoanConfig,
  tags: string[]
): Promise<void> {
  const { error } = await supabase
    .from('saved_comparisons')
    .update({
      name,
      loan_a: loanA as unknown as Json,
      loan_b: loanB as unknown as Json,
      tags,
    })
    .eq('id', id);
  
  if (error) throw error;
}

export async function deleteComparison(id: string): Promise<void> {
  const { error } = await supabase
    .from('saved_comparisons')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

export async function getComparisons() {
  const { data, error } = await supabase
    .from('saved_comparisons')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return data;
}
