'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/browser'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Workflow } from '@/lib/types'
import { formatRelativeTime } from '@/lib/utils'
import { 
  Zap, 
  Loader2, 
  Users, 
  Activity,
  AlertTriangle,
  CheckCircle,
  XCircle
} from 'lucide-react'

export default function AdminPage() {
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    failed: 0,
    running: 0
  })
  const supabase = createClient()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    const { data: workflowsData } = await supabase
      .from('workflows')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50)

    if (workflowsData) {
      setWorkflows(workflowsData as Workflow[])
      
      const counts = {
        total: workflowsData.length,
        completed: workflowsData.filter(w => w.status === 'completed').length,
        failed: workflowsData.filter(w => w.status === 'failed').length,
        running: workflowsData.filter(w => w.status === 'running' || w.status === 'planning').length
      }
      setStats(counts)
    }
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
              ← Back
            </Link>
            <div className="h-6 w-px bg-border" />
            <h1 className="font-semibold">Admin Panel</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="p-6 rounded-xl border border-border bg-card">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total Workflows</p>
              </div>
            </div>
          </div>
          <div className="p-6 rounded-xl border border-border bg-card">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <div>
                <p className="text-2xl font-bold">{stats.completed}</p>
                <p className="text-sm text-muted-foreground">Completed</p>
              </div>
            </div>
          </div>
          <div className="p-6 rounded-xl border border-border bg-card">
            <div className="flex items-center gap-3">
              <Activity className="w-5 h-5 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{stats.running}</p>
                <p className="text-sm text-muted-foreground">Running</p>
              </div>
            </div>
          </div>
          <div className="p-6 rounded-xl border border-border bg-card">
            <div className="flex items-center gap-3">
              <XCircle className="w-5 h-5 text-red-500" />
              <div>
                <p className="text-2xl font-bold">{stats.failed}</p>
                <p className="text-sm text-muted-foreground">Failed</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 rounded-xl border border-border bg-card">
          <h2 className="font-semibold mb-4">Recent Workflows</h2>
          <div className="space-y-2">
            {workflows.map((workflow) => (
              <div 
                key={workflow.id}
                className="flex items-center justify-between p-3 rounded bg-background"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{workflow.title}</p>
                  <p className="text-sm text-muted-foreground truncate">
                    {workflow.prompt.slice(0, 80)}...
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <Badge variant={workflow.status === 'completed' ? 'default' : 'secondary'}>
                    {workflow.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {formatRelativeTime(workflow.created_at)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}