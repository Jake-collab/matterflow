'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase/browser'
import { Button } from '@/components/ui/button'
import { Workflow, WorkflowStatus } from '@/lib/types'
import { formatRelativeTime, truncate } from '@/lib/utils'
import { 
  Zap, 
  Plus, 
  Loader2, 
  Search, 
  Clock,
  Play,
  ArrowRight
} from 'lucide-react'

function StatusBadge({ status }: { status: WorkflowStatus }) {
  const styles: Record<WorkflowStatus, { class: string; label: string }> = {
    queued: { class: 'queued', label: 'Queued' },
    planning: { class: 'planning', label: 'Planning' },
    running: { class: 'running', label: 'Running' },
    needs_approval: { class: 'needs_approval', label: 'Needs Approval' },
    completed: { class: 'completed', label: 'Completed' },
    failed: { class: 'failed', label: 'Failed' },
    stopped: { class: 'stopped', label: 'Stopped' },
  }

  const style = styles[status] || styles.queued

  return (
    <span className={`status-badge ${style.class}`}>
      {status === 'running' && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
      {style.label}
    </span>
  )
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
    }
  }, [user, authLoading, router])

  useEffect(() => {
    if (user) {
      fetchWorkflows()
    }
  }, [user])

  const fetchWorkflows = async () => {
    const { data, error } = await supabase
      .from('workflows')
      .select('*')
      .eq('user_id', user?.id)
      .order('created_at', { ascending: false })
      .limit(20)

    if (!error && data) {
      setWorkflows(data as Workflow[])
    }
    setLoading(false)
  }

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Zap className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold">Matter</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/studio">
              <Button variant="ghost" size="sm">
                Studio
              </Button>
            </Link>
            <Button variant="ghost" size="sm" onClick={() => supabase.auth.signOut()}>
              Sign out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold mb-1">Dashboard</h1>
            <p className="text-muted-foreground">
              Manage your AI workflows
            </p>
          </div>
          <Link href="/workflows/new">
            <Button className="glow-subtle">
              <Plus className="w-5 h-5 mr-2" />
              New Workflow
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : workflows.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-border rounded-2xl">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-secondary flex items-center justify-center">
              <Search className="w-8 h-8 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-semibold mb-2">No workflows yet</h2>
            <p className="text-muted-foreground mb-6">
              Create your first workflow to get started
            </p>
            <Link href="/workflows/new">
              <Button>
                <Plus className="w-5 h-5 mr-2" />
                Create Workflow
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {workflows.map((workflow) => (
              <Link 
                key={workflow.id} 
                href={`/workflows/${workflow.id}`}
                className="block p-4 rounded-xl border border-border bg-card hover:border-primary/30 transition-all"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold truncate">
                        {workflow.title || 'Untitled Workflow'}
                      </h3>
                      <StatusBadge status={workflow.status} />
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                      {truncate(workflow.prompt, 150)}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatRelativeTime(workflow.created_at)}
                      </span>
                      {workflow.target_url && (
                        <span className="flex items-center gap-1">
                          <Play className="w-3 h-3" />
                          {new URL(workflow.target_url).hostname}
                        </span>
                      )}
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-muted-foreground shrink-0" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}