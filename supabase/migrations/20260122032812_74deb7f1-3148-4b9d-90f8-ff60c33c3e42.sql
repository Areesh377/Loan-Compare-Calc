-- Create saved_comparisons table
CREATE TABLE public.saved_comparisons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'Untitled Comparison',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  loan_a JSONB NOT NULL,
  loan_b JSONB NOT NULL,
  tags TEXT[] DEFAULT '{}',
  synced_to_drive BOOLEAN DEFAULT false,
  drive_file_id TEXT
);

-- Create index for faster queries
CREATE INDEX idx_saved_comparisons_created_at ON public.saved_comparisons(created_at DESC);
CREATE INDEX idx_saved_comparisons_tags ON public.saved_comparisons USING GIN(tags);

-- Enable Row Level Security (allowing public access for local-first approach)
ALTER TABLE public.saved_comparisons ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (no auth required for local use)
CREATE POLICY "Allow public read access" 
ON public.saved_comparisons 
FOR SELECT 
USING (true);

CREATE POLICY "Allow public insert access" 
ON public.saved_comparisons 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Allow public update access" 
ON public.saved_comparisons 
FOR UPDATE 
USING (true);

CREATE POLICY "Allow public delete access" 
ON public.saved_comparisons 
FOR DELETE 
USING (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_saved_comparisons_updated_at
BEFORE UPDATE ON public.saved_comparisons
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();