export type WorkflowStatus = 
  | 'queued'
  | 'planning'
  | 'running'
  | 'needs_approval'
  | 'completed'
  | 'failed'
  | 'stopped'

export type StepStatus = 
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'

export type ApprovalStatus = 
  | 'pending'
  | 'approved'
  | 'rejected'

export interface Profile {
  id: string
  email: string
  full_name: string | null
  plan: string
  created_at: string
}

export interface Workflow {
  id: string
  user_id: string
  title: string
  prompt: string
  target_url: string | null
  status: WorkflowStatus
  requires_approval: boolean
  final_summary: string | null
  error_message: string | null
  created_at: string
  updated_at: string
}

export interface WorkflowStep {
  id: string
  workflow_id: string
  step_number: number
  type: string
  description: string
  status: StepStatus
  input: Record<string, unknown> | null
  output: Record<string, unknown> | null
  screenshot_url: string | null
  error_message: string | null
  created_at: string
}

export interface WorkflowEvent {
  id: string
  workflow_id: string
  role: 'user' | 'assistant' | 'system'
  message: string
  metadata: Record<string, unknown> | null
  created_at: string
}

export interface ApprovalRequest {
  id: string
  workflow_id: string
  step_id: string | null
  action_type: string
  description: string
  payload: Record<string, unknown> | null
  status: ApprovalStatus
  user_response: string | null
  created_at: string
  resolved_at: string | null
}

export interface WorkflowFile {
  id: string
  workflow_id: string
  file_name: string
  file_type: string
  storage_path: string
  created_at: string
}

export interface BrowserSession {
  id: string
  workflow_id: string
  runtime_id: string | null
  status: string
  created_at: string
  ended_at: string | null
}

export interface DesktopSession {
  id: string
  user_id: string
  device_name: string | null
  os: string | null
  status: string
  pairing_code_hash: string | null
  created_at: string
  last_seen_at: string | null
}

export interface DesktopTrace {
  id: string
  user_id: string
  session_id: string | null
  title: string | null
  app_name: string | null
  status: string
  raw_trace: Record<string, unknown> | null
  converted_workflow: Record<string, unknown> | null
  final_instructions: string | null
  created_at: string
}

export interface DesktopTraceEvent {
  id: string
  trace_id: string
  event_type: string
  app_name: string | null
  window_title: string | null
  x: number | null
  y: number | null
  text_value: string | null
  masked: boolean
  screenshot_url: string | null
  metadata: Record<string, unknown> | null
  created_at: string
}

export interface WorkflowPlan {
  goal: string
  assumptions: string[]
  steps: PlanStep[]
  expected_outputs: string[]
}

export interface PlanStep {
  description: string
  tool: string
  risk_level: 'low' | 'medium' | 'high'
  requires_approval: boolean
}

export interface BrowserAction {
  action: string
  url?: string
  selector?: string
  text?: string
  key?: string
  value?: string
  options?: { label: string; value: string }[]
  wait?: number
  direction?: 'up' | 'down'
  action_type?: string
  description?: string
  payload?: Record<string, unknown>
}