import { AlertCircle } from 'lucide-react';

interface AnalystVerdictProps {
  winner: string;
  savings: number;
  message: string;
}

export function AnalystVerdict({ winner, savings, message }: AnalystVerdictProps) {
  // Parse message to bold the important parts
  const formattedMessage = message
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

  return (
    <div className="loan-card animate-fade-in">
      <div className="p-6">
        <div className="flex items-center gap-2 mb-3">
          <AlertCircle className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Analyst Verdict
          </h3>
        </div>
        
        <p 
          className="text-sm leading-relaxed"
          dangerouslySetInnerHTML={{ __html: formattedMessage }}
        />
        
        <p className="text-xs text-muted-foreground mt-3">
          Ensure to check early exit fees if you plan to refinance before Month 60.
        </p>
      </div>
    </div>
  );
}
