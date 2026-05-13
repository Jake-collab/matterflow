-- Matter Platform Database Schema
-- Run this in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'team')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Workflows table
CREATE TABLE public.workflows (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  prompt TEXT NOT NULL,
  target_url TEXT,
  status TEXT DEFAULT 'queued' CHECK (status IN ('queued', 'planning', 'running', 'needs_approval', 'completed', 'failed', 'stopped')),
  requires_approval BOOLEAN DEFAULT true,
  final_summary TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Workflow Steps table
CREATE TABLE public.workflow_steps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workflow_id UUID NOT NULL REFERENCES public.workflows(id) ON DELETE CASCADE,
  step_number INTEGER NOT NULL,
  type TEXT,
  description TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  input JSONB,
  output JSONB,
  screenshot_url TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Workflow Events table
CREATE TABLE public.workflow_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workflow_id UUID NOT NULL REFERENCES public.workflows(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  message TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Approval Requests table
CREATE TABLE public.approval_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workflow_id UUID NOT NULL REFERENCES public.workflows(id) ON DELETE CASCADE,
  step_id UUID REFERENCES public.workflow_steps(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL,
  description TEXT NOT NULL,
  payload JSONB,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  user_response TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

-- 6. Workflow Files table
CREATE TABLE public.workflow_files (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workflow_id UUID NOT NULL REFERENCES public.workflows(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_type TEXT,
  storage_path TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. Browser Sessions table
CREATE TABLE public.browser_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workflow_id UUID NOT NULL REFERENCES public.workflows(id) ON DELETE CASCADE,
  runtime_id TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'ended')),
  created_at TIMESTAMPTZ DEFAULT now(),
  ended_at TIMESTAMPTZ
);

-- 8. Desktop Sessions table (for Matter Studio)
CREATE TABLE public.desktop_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_name TEXT,
  os TEXT,
  status TEXT DEFAULT 'disconnected' CHECK (status IN ('connected', 'disconnected')),
  pairing_code_hash TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  last_seen_at TIMESTAMPTZ
);

-- 9. Desktop Traces table (for Matter Studio)
CREATE TABLE public.desktop_traces (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.desktop_sessions(id) ON DELETE SET NULL,
  title TEXT,
  app_name TEXT,
  status TEXT DEFAULT 'recording' CHECK (status IN ('recording', 'completed', 'failed')),
  raw_trace JSONB,
  converted_workflow JSONB,
  final_instructions TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 10. Desktop Trace Events table (for Matter Studio)
CREATE TABLE public.desktop_trace_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trace_id UUID NOT NULL REFERENCES public.desktop_traces(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('click', 'type', 'hotkey', 'screenshot', 'app_switch', 'note')),
  app_name TEXT,
  window_title TEXT,
  x INTEGER,
  y INTEGER,
  text_value TEXT,
  masked BOOLEAN DEFAULT false,
  screenshot_url TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approval_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.browser_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.desktop_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.desktop_traces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.desktop_trace_events ENABLE ROW LEVEL SECURITY;

-- RLS Policies for Profiles
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- RLS Policies for Workflows
CREATE POLICY "Users can view their own workflows"
  ON public.workflows FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create workflows"
  ON public.workflows FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own workflows"
  ON public.workflows FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own workflows"
  ON public.workflows FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for Workflow Steps
CREATE POLICY "Users can view steps for their workflows"
  ON public.workflow_steps FOR SELECT
  USING (
    workflow_id IN (
      SELECT id FROM public.workflows WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create steps for their workflows"
  ON public.workflow_steps FOR INSERT
  WITH CHECK (
    workflow_id IN (
      SELECT id FROM public.workflows WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update steps for their workflows"
  ON public.workflow_steps FOR UPDATE
  USING (
    workflow_id IN (
      SELECT id FROM public.workflows WHERE user_id = auth.uid()
    )
  );

-- RLS Policies for Workflow Events
CREATE POLICY "Users can view events for their workflows"
  ON public.workflow_events FOR SELECT
  USING (
    workflow_id IN (
      SELECT id FROM public.workflows WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create events for their workflows"
  ON public.workflow_events FOR INSERT
  WITH CHECK (
    workflow_id IN (
      SELECT id FROM public.workflows WHERE user_id = auth.uid()
    )
  );

-- RLS Policies for Approval Requests
CREATE POLICY "Users can view approval requests for their workflows"
  ON public.approval_requests FOR SELECT
  USING (
    workflow_id IN (
      SELECT id FROM public.workflows WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update approval requests for their workflows"
  ON public.approval_requests FOR UPDATE
  USING (
    workflow_id IN (
      SELECT id FROM public.workflows WHERE user_id = auth.uid()
    )
  );

-- RLS Policies for Workflow Files
CREATE POLICY "Users can view files for their workflows"
  ON public.workflow_files FOR SELECT
  USING (
    workflow_id IN (
      SELECT id FROM public.workflows WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create files for their workflows"
  ON public.workflow_files FOR INSERT
  WITH CHECK (
    workflow_id IN (
      SELECT id FROM public.workflows WHERE user_id = auth.uid()
    )
  );

-- RLS Policies for Browser Sessions
CREATE POLICY "Users can view browser sessions for their workflows"
  ON public.browser_sessions FOR SELECT
  USING (
    workflow_id IN (
      SELECT id FROM public.workflows WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create browser sessions for their workflows"
  ON public.browser_sessions FOR INSERT
  WITH CHECK (
    workflow_id IN (
      SELECT id FROM public.workflows WHERE user_id = auth.uid()
    )
  );

-- RLS Policies for Desktop Sessions
CREATE POLICY "Users can view their own desktop sessions"
  ON public.desktop_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create desktop sessions"
  ON public.desktop_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own desktop sessions"
  ON public.desktop_sessions FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS Policies for Desktop Traces
CREATE POLICY "Users can view their own desktop traces"
  ON public.desktop_traces FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create desktop traces"
  ON public.desktop_traces FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own desktop traces"
  ON public.desktop_traces FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS Policies for Desktop Trace Events
CREATE POLICY "Users can view trace events for their traces"
  ON public.desktop_trace_events FOR SELECT
  USING (
    trace_id IN (
      SELECT id FROM public.desktop_traces WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create trace events for their traces"
  ON public.desktop_trace_events FOR INSERT
  WITH CHECK (
    trace_id IN (
      SELECT id FROM public.desktop_traces WHERE user_id = auth.uid()
    )
  );

-- Function to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-create profile
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Indexes for better query performance
CREATE INDEX idx_workflows_user_id ON public.workflows(user_id);
CREATE INDEX idx_workflows_status ON public.workflows(status);
CREATE INDEX idx_workflows_created_at ON public.workflows(created_at DESC);
CREATE INDEX idx_workflow_steps_workflow_id ON public.workflow_steps(workflow_id);
CREATE INDEX idx_workflow_events_workflow_id ON public.workflow_events(workflow_id);
CREATE INDEX idx_approval_requests_workflow_id ON public.approval_requests(workflow_id);
CREATE INDEX idx_workflow_files_workflow_id ON public.workflow_files(workflow_id);
CREATE INDEX idx_browser_sessions_workflow_id ON public.browser_sessions(workflow_id);
CREATE INDEX idx_desktop_sessions_user_id ON public.desktop_sessions(user_id);
CREATE INDEX idx_desktop_traces_user_id ON public.desktop_traces(user_id);
CREATE INDEX idx_desktop_trace_events_trace_id ON public.desktop_trace_events(trace_id);

-- Storage bucket for workflow files
INSERT INTO storage.buckets (id, name, public)
VALUES ('workflow-files', 'workflow-files', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policy for workflow files (service role can manage, users can read their own)
CREATE POLICY "Users can view their own workflow files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'workflow-files' 
    AND workflow_id IN (
      SELECT id FROM public.workflows WHERE user_id = auth.uid()
    )
  );

COMMENT ON TABLE public.profiles IS 'User profiles with plan information';
COMMENT ON TABLE public.workflows IS 'AI workflow executions';
COMMENT ON TABLE public.workflow_steps IS 'Individual steps in a workflow execution';
COMMENT ON TABLE public.workflow_events IS 'Event log for workflow execution';
COMMENT ON TABLE public.approval_requests IS 'User approval requests for sensitive actions';
COMMENT ON TABLE public.workflow_files IS 'Generated files from workflow execution';
COMMENT ON TABLE public.browser_sessions IS 'Browser session tracking';
COMMENT ON TABLE public.desktop_sessions IS 'Connected Matter Studio devices';
COMMENT ON TABLE public.desktop_traces IS 'Recorded desktop workflows';
COMMENT ON TABLE public.desktop_trace_events IS 'Events from desktop recording';

-- Demo workflow for testing
INSERT INTO public.workflows (id, user_id, title, prompt, target_url, status, requires_approval, final_summary, created_at, updated_at)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000000', -- System user placeholder
  'Demo: Research Example.com',
  'Go to https://example.com, read the page, take a screenshot, summarize what the website says, and create a Markdown report.',
  'https://example.com',
  'completed',
  true,
  '# Example Domain Summary\n\nThis is a placeholder domain used for testing and documentation purposes. The demo workflow shows how Matter can navigate websites, extract content, and generate reports.\n\n**Results:**\n- Successfully navigated to example.com\n- Extracted page content\n- Generated summary report\n- Workflow completed successfully',
  NOW() - INTERVAL '1 hour',
  NOW() - INTERVAL '30 minutes'
);