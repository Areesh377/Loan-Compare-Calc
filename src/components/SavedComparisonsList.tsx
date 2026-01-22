import { useState, useEffect } from 'react';
import { FolderOpen, Trash2, Search, Calendar, Tag, RefreshCw, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { LoanConfig } from '@/types/loan';
import { cn } from '@/lib/utils';

interface SavedComparison {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  loan_a: LoanConfig;
  loan_b: LoanConfig;
  tags: string[];
  synced_to_drive: boolean;
}

interface SavedComparisonsListProps {
  isOpen: boolean;
  onClose: () => void;
  onLoad: (loanA: LoanConfig, loanB: LoanConfig) => void;
}

export function SavedComparisonsList({ isOpen, onClose, onLoad }: SavedComparisonsListProps) {
  const [comparisons, setComparisons] = useState<SavedComparison[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  
  useEffect(() => {
    if (isOpen) {
      fetchComparisons();
    }
  }, [isOpen]);
  
  const fetchComparisons = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('saved_comparisons')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      // Transform the data to match our interface
      const transformed = (data || []).map(item => ({
        ...item,
        loan_a: item.loan_a as unknown as LoanConfig,
        loan_b: item.loan_b as unknown as LoanConfig,
        tags: item.tags || [],
      }));
      
      setComparisons(transformed);
    } catch (error) {
      console.error('Error fetching comparisons:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this comparison?')) return;
    
    try {
      const { error } = await supabase
        .from('saved_comparisons')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      setComparisons(comparisons.filter(c => c.id !== id));
    } catch (error) {
      console.error('Error deleting comparison:', error);
    }
  };
  
  const handleLoad = (comparison: SavedComparison) => {
    onLoad(comparison.loan_a, comparison.loan_b);
    onClose();
  };
  
  // Get all unique tags
  const allTags = [...new Set(comparisons.flatMap(c => c.tags))];
  
  // Filter comparisons
  const filteredComparisons = comparisons.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.loan_a.lender.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.loan_b.lender.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesTag = !selectedTag || c.tags.includes(selectedTag);
    
    return matchesSearch && matchesTag;
  });
  
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
      <div className="bg-background rounded-xl shadow-2xl w-full max-w-2xl mx-4 max-h-[80vh] flex flex-col animate-scale-in">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <FolderOpen className="h-5 w-5" />
            Saved Comparisons
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchComparisons}
              className="p-2 hover:bg-muted rounded-lg transition-colors"
              title="Refresh"
            >
              <RefreshCw className={cn('h-5 w-5', loading && 'animate-spin')} />
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-muted rounded-lg transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        
        {/* Search and Filters */}
        <div className="p-4 border-b border-border space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field w-full pl-10"
              placeholder="Search comparisons..."
            />
          </div>
          
          {allTags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedTag(null)}
                className={cn(
                  'px-3 py-1 text-xs rounded-full transition-colors',
                  !selectedTag ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'
                )}
              >
                All
              </button>
              {allTags.map(tag => (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                  className={cn(
                    'px-3 py-1 text-xs rounded-full transition-colors flex items-center gap-1',
                    selectedTag === tag ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'
                  )}
                >
                  <Tag className="h-3 w-3" />
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>
        
        {/* List */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : filteredComparisons.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FolderOpen className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No saved comparisons found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredComparisons.map(comparison => (
                <div
                  key={comparison.id}
                  className="p-4 border border-border rounded-lg hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-medium">{comparison.name}</h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        {comparison.loan_a.lender} vs {comparison.loan_b.lender}
                      </p>
                      <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {new Date(comparison.created_at).toLocaleString()}
                      </div>
                      {comparison.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {comparison.tags.map(tag => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 bg-muted rounded text-xs"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleLoad(comparison)}
                        className="px-4 py-2 bg-primary text-primary-foreground text-sm rounded-lg hover:bg-primary/90 transition-colors"
                      >
                        Load
                      </button>
                      <button
                        onClick={() => handleDelete(comparison.id)}
                        className="p-2 text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
