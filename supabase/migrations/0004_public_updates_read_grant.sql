-- Allow the public website and app to read published updates.
-- Row Level Security remains enabled; existing SELECT policies still control which rows are visible.
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.updates TO anon, authenticated;
