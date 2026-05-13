'use client'

import { useEffect, useState, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase/browser'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Workflow, WorkflowEvent, WorkflowStep, ApprovalRequest, WorkflowStatus } from '@/lib/types'
import { formatRelativeTime, formatDate } from '@/lib/utils'
import { 
  Zap, 
  Loader2, 
  ArrowLeft, 
  Play, 
  Pause, 
  Square, 
  Clock,
  CheckCircle, 
  XCircle,
  AlertTriangle,
  FileText,
  Download,
  RefreshCw,
  Check,
  Send
} from 'lucide-react'

function StatusBadge({ status }: { status: WorkflowStatus }) {
  const styles: Record<WorkflowStatus, { class: string; label: string; icon: React.ReactNode }> = {
    queued: { class: 'queued', label: 'Queued', icon: <Clock className="w-3 h-3" /> },
    planning: { class: 'planning', label: 'Planning', icon: <Loader2 className="w-3 h-3 animate-spin" /> },
    running: { class: 'running', label: 'Running', icon: <Loader2 className="w-3 h-3 animate-spin" /> },
    needs_approval: { class: 'needs_approval', label: 'Needs Approval', icon: <AlertTriangle className="w-3 h-3" /> },
    completed: { class: 'completed', label: 'Completed', icon: <CheckCircle className="w-3 h-3" /> },
    failed: { class: 'failed', label: 'Failed', icon: <XCircle className="w-3 h-3" /> },
    stopped: { class: 'stopped', label: 'Stopped', icon: <Square className="w-3 h-3" /> },
  }

  const style = styles[status] || styles.queued

  return (
    <span className={`status-badge ${style.class} inline-flex items-center gap-1`}>
      {style.icon}
      {style.label}
    </span>
  )
}

function ApprovalPanel({ 
  approval, 
  onApprove, 
  onReject,
  loading 
}: { 
  approval: ApprovalRequest | null
  onApprove: () => void
  onReject: () => void
  loading: boolean
}) {
  if (!approval) return null

  return (
    <div className="p-4 rounded-xl border border-yellow-500/30 bg-yellow-500/10">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-yellow-500 shrink-0 mt-0.5" />
        <div className="flex-1">
          <h3 className="font-semibold mb-1">Approval Required</h3>
          <p className="text-sm text-muted-foreground mb-3">
            {approval.description}
          </p>
          {approval.payload && (
            <div className="text-xs p-2 rounded bg-background border border-border mb-3">
              <pre className="whitespace-pre-wrap">
                {JSON.stringify(approval.payload, null, 2)}
              </pre>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Button 
              size="sm" 
              onClick={onApprove} 
              disabled={loading}
            >
              <Check className="w-4 h-4 mr-1" />
              Approve
            </Button>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={onReject}
              disabled={loading}
            >
              <XCircle className="w-4 h-4 mr-1" />
              Reject
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function WorkflowDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [workflow, setWorkflow] = useState<Workflow | null>(null)
  const [events, setEvents] = useState<WorkflowEvent[]>([])
  const [steps, setSteps] = useState<WorkflowStep[]>([])
  const [approval, setApproval] = useState<ApprovalRequest | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
    }
  }, [user, authLoading, router])

  useEffect(() => {
    if (user && resolvedParams.id) {
      fetchWorkflow()
      
      // Set up realtime subscription
      const channel = supabase
        .channel(`workflow:${resolvedParams.id}`)
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'workflows',
          filter: `id=eq.${resolvedParams.id}`
        }, () => {
          fetchWorkflow()
        })
        .on('postgres_changes', { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'workflow_events',
          filter: `workflow_id=eq.${resolvedParams.id}`
        }, (payload) => {
          setEvents(prev => [...prev, payload.new as WorkflowEvent])
        })
        .subscribe()

      return () => {
        supabase.removeChannel(channel)
      }
    }
  }, [user, resolvedParams.id])

  const fetchWorkflow = async () => {
    const { data: workflowData } = await supabase
      .from('workflows')
      .select('*')
      .eq('id', resolvedParams.id)
      .single()

    if (workflowData) {
      setWorkflow(workflowData as Workflow)
      
      // Fetch related data
      const [eventsRes, stepsRes, approvalRes] = await Promise.all([
        supabase.from('workflow_events').select('*').eq('workflow_id', resolvedParams.id).order('created_at', { ascending: true }),
        supabase.from('workflow_steps').select('*').eq('workflow_id', resolvedParams.id).order('step_number', { ascending: true }),
        supabase.from('approval_requests').select('*').eq('workflow_id', resolvedParams.id).eq('status', 'pending').order('created_at', { ascending: false }).limit(1).single()
      ])

      if (eventsRes.data) setEvents(eventsRes.data as WorkflowEvent[])
      if (stepsRes.data) setSteps(stepsRes.data as WorkflowStep[])
      if (approvalRes.data) setApproval(approvalRes.data as ApprovalRequest)
    }
    setLoading(false)
  }

  const handleApprove = async () => {
    setActionLoading(true)
    await supabase
      .from('approval_requests')
      .update({ status: 'approved', user_response: 'approved', resolved_at: new Date().toISOString() })
      .eq('id', approval?.id)
    
    await supabase
      .from('workflows')
      .update({ status: 'running' })
      .eq('id', workflow?.id)

    await fetchWorkflow()
    setActionLoading(false)
  }

  const handleReject = async () => {
    setActionLoading(true)
    await supabase
      .from('approval_requests')
      .update({ status: 'rejected', user_response: 'rejected', resolved_at: new Date().toISOString() })
      .eq('id', approval?.id)
    
    await supabase
      .from('workflows')
      .update({ status: 'stopped' })
      .eq('id', workflow?.id)

    await fetchWorkflow()
    setActionLoading(false)
  }

  const handleStop = async () => {
    setActionLoading(true)
    await supabase
      .from('workflows')
      .update({ status: 'stopped' })
      .eq('id', workflow?.id)
    
    await fetchWorkflow()
    setActionLoading(false)
  }

  const handleRetry = async () => {
    setActionLoading(true)
    await supabase
      .from('workflows')
      .update({ status: 'queued', error_message: null })
      .eq('id', workflow?.id)
    
    await fetchWorkflow()
    setActionLoading(false)
  }

  if (authLoading || loading || !workflow) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user || workflow.user_id !== user.id) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-xl font-semibold mb-2">Access Denied</h1>
          <p className="text-muted-foreground mb-4">You don't have permission to view this workflow</p>
          <Link href="/dashboard">
            <Button>Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    )
  }

  const currentStep = steps.find(s => s.status === 'running')
  const latestScreenshot = steps.find(s => s.screenshot_url)?.screenshot_url

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-5 h-5" />
              <span className="hidden sm:inline">Back</span>
            </Link>
            <div className="h-6 w-px bg-border" />
            <div>
              <h1 className="font-semibold truncate max-w-[300px]">
                {workflow.title || 'Workflow'}
              </h1>
              <StatusBadge status={workflow.status} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            {workflow.status === 'running' && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleStop}
                disabled={actionLoading}
              >
                <Square className="w-4 h-4 mr-1" />
                Stop
              </Button>
            )}
            {(workflow.status === 'failed' || workflow.status === 'stopped') && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleRetry}
                disabled={actionLoading}
              >
                <RefreshCw className="w-4 h-4 mr-1" />
                Retry
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel - Info */}
          <div className="space-y-6">
            <div className="p-4 rounded-xl border border-border bg-card">
              <h2 className="font-semibold mb-3">Workflow Details</h2>
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-muted-foreground">Started</span>
                  <p>{formatDate(workflow.created_at)}</p>
                </div>
                {workflow.target_url && (
                  <div>
                    <span className="text-muted-foreground">Target URL</span>
                    <a 
                      href={workflow.target_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-primary hover:underline block truncate"
                    >
                      {workflow.target_url}
                    </a>
                  </div>
                )}
                <div>
                  <span className="text-muted-foreground">Requires Approval</span>
                  <p>{workflow.requires_approval ? 'Yes' : 'No'}</p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-border bg-card">
              <h2 className="font-semibold mb-3">Original Prompt</h2>
              <p className="text-sm text-muted-foreground">
                {workflow.prompt}
              </p>
            </div>

            {approval && (
              <ApprovalPanel 
                approval={approval}
                onApprove={handleApprove}
                onReject={handleReject}
                loading={actionLoading}
              />
            )}

            {workflow.error_message && (
              <div className="p-4 rounded-xl border border-destructive/30 bg-destructive/10">
                <div className="flex items-start gap-3">
                  <XCircle className="w-5 h-5 text-destructive shrink-0" />
                  <div>
                    <h3 className="font-semibold mb-1">Error</h3>
                    <p className="text-sm text-muted-foreground">
                      {workflow.error_message}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Center Panel - Browser */}
          <div className="lg:col-span-1">
            <div className="browser-frame sticky top-6">
              <div className="browser-toolbar">
                <div className="browser-dots">
                  <div className="browser-dot bg-red-500" />
                  <div className="browser-dot bg-yellow-500" />
                  <div className="browser-dot bg-green-500" />
                </div>
                <div className="browser-url">
                  {workflow.target_url || 'Waiting for execution...'}
                </div>
              </div>
              <div className="browser-content min-h-[300px] flex items-center justify-center">
                {workflow.status === 'running' || workflow.status === 'planning' ? (
                  <div className="text-center p-4">
                    <Loader2 className="w-8 h-8 mx-auto mb-3 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground">
                      {workflow.status === 'planning' ? 'Planning steps...' : 'Executing workflow...'}
                    </p>
                    {currentStep && (
                      <p className="text-xs text-muted-foreground mt-2">
                        {currentStep.description}
                      </p>
                    )}
                  </div>
                ) : workflow.status === 'needs_approval' ? (
                  <div className="text-center p-4">
                    <AlertTriangle className="w-8 h-8 mx-auto mb-3 text-yellow-500" />
                    <p className="text-sm text-muted-foreground">
                      Waiting for your approval...
                    </p>
                  </div>
                ) : latestScreenshot ? (
                  <img 
                    src={latestScreenshot} 
                    alt="Browser screenshot" 
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-center p-4 text-muted-foreground">
                    <FileText className="w-8 h-8 mx-auto mb-3 opacity-50" />
                    <p className="text-sm">
                      {workflow.status === 'completed' ? 'Execution complete' : 'No screenshot yet'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Panel - Logs & Results */}
          <div className="space-y-6">
            <div className="p-4 rounded-xl border border-border bg-card">
              <h2 className="font-semibold mb-3">Action Log</h2>
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {events.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No actions yet</p>
                ) : (
                  events.map((event) => (
                    <div 
                      key={event.id} 
                      className={`text-sm p-2 rounded ${
                        event.role === 'user' 
                          ? 'bg-primary/10 ml-4' 
                          : event.role === 'assistant'
                          ? 'bg-secondary mr-4'
                          : 'bg-muted text-center'
                      }`}
                    >
                      <span className="text-xs text-muted-foreground block mb-1">
                        {formatRelativeTime(event.created_at)}
                      </span>
                      {event.message}
                    </div>
                  ))
                )}
              </div>
            </div>

            {workflow.final_summary && (
              <div className="p-4 rounded-xl border border-border bg-card">
                <h2 className="font-semibold mb-3">Final Summary</h2>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {workflow.final_summary}
                </p>
                <Button variant="outline" size="sm" className="mt-3">
                  <Download className="w-4 h-4 mr-1" />
                  Download Report
                </Button>
              </div>
            )}

            {steps.length > 0 && (
              <div className="p-4 rounded-xl border border-border bg-card">
                <h2 className="font-semibold mb-3">Steps ({steps.length})</h2>
                <div className="space-y-2">
                  {steps.map((step) => (
                    <div 
                      key={step.id}
                      className="flex items-center gap-2 text-sm"
                    >
                      {step.status === 'completed' ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : step.status === 'running' ? (
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      ) : step.status === 'failed' ? (
                        <XCircle className="w-4 h-4 text-destructive" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-border" />
                      )}
                      <span className="text-muted-foreground">{step.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}