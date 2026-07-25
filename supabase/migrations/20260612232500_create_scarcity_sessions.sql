-- Create the scarcity_sessions table
CREATE TABLE public.scarcity_sessions (
    session_id UUID PRIMARY KEY,
    shirts_remaining INTEGER NOT NULL DEFAULT 250,
    sold_out_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.scarcity_sessions ENABLE ROW LEVEL SECURITY;

-- Create policies
-- We only want the edge function (using service_role key) to read/write, 
-- but if we want to allow the anon client to read directly (not recommended for smoke & mirrors), we would add anon policies.
-- Since the edge function will handle it with the service_role key, we don't need anon policies.

-- Create an index for sold_out_at for potential cleanup queries
CREATE INDEX idx_scarcity_sessions_sold_out_at ON public.scarcity_sessions(sold_out_at);

-- Trigger to update 'updated_at'
CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.scarcity_sessions
  FOR EACH ROW EXECUTE FUNCTION extensions.moddatetime('updated_at');
