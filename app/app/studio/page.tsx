'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase/browser'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { DesktopSession, DesktopTrace, DesktopTraceEvent } from '@/lib/types'
import { formatRelativeTime } from '@/lib/utils'
import { 
  Zap, 
  Loader2, 
  ArrowLeft, 
  Monitor, 
  Download, 
  MousePointer, 
  Keyboard,
  Camera,
  Link2,
  Trash2,
  Play,
  Square,
  AlertTriangle,
  CheckCircle,
  XCircle
} from 'lucide-react'

export default function StudioPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [sessions, setSessions] = useState<DesktopSession[]>([])
  const [traces, setTraces] = useState<DesktopTrace[]>([])
  const [selectedTrace, setSelectedTrace] = useState<DesktopTrace | null>(null)
  const [traceEvents, setTraceEvents] = useState<DesktopTraceEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [recording, setRecording] = useState(false)
  const [pairingCode, setPairingCode] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
    }
  }, [user, authLoading, router])

  useEffect(() => {
    if (user) {
      fetchData()
    }
  }, [user])

  const fetchData = async () => {
    const [sessionsRes, tracesRes] = await Promise.all([
      supabase.from('desktop_sessions').select('*').eq('user_id', user?.id).order('created_at', { ascending: false }),
      supabase.from('desktop_traces').select('*').eq('user_id', user?.id).order('created_at', { ascending: false })
    ])

    if (sessionsRes.data) setSessions(sessionsRes.data as DesktopSession[])
    if (tracesRes.data) setTraces(tracesRes.data as DesktopTrace[])
    setLoading(false)
  }

  const handleStartRecording = () => {
    // Generate a pairing code for MVP demo
    const code = Math.random().toString(36).substring(2, 8).toUpperCase()
    setPairingCode(code)
    setRecording(true)
  }

  const handleStopRecording = () => {
    setPairingCode(null)
    setRecording(false)
  }

  const loadTraceEvents = async (traceId: string) => {
    const { data } = await supabase
      .from('desktop_trace_events')
      .select('*')
      .eq('trace_id', traceId)
      .order('created_at', { ascending: true })

    if (data) setTraceEvents(data as DesktopTraceEvent[])
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
              <Monitor className="w-6 h-6 text-muted-foreground" />
            </div>
          </div>
          <h1 className="text-2xl font-bold">Matter Studio</h1>
          <p className="text-muted-foreground">
            Record desktop workflows and convert them to reusable automations
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel - Recording */}
          <div className="space-y-6">
            <div className="p-6 rounded-xl border border-border bg-card">
              <h2 className="font-semibold mb-4 flex items-center gap-2">
                <Monitor className="w-5 h-5" />
                Connect Desktop App
              </h2>
              <p className="text-sm text-muted-foreground mb-4">
                Download Matter Studio Helper to enable desktop recording on your computer.
              </p>
              <Button className="w-full" variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Download Matter Studio Helper
              </Button>
              <div className="mt-4 pt-4 border-t border-border">
                <p className="text-xs text-muted-foreground">
                  Available for Mac and Windows. Requires macOS 12+ or Windows 10+.
                </p>
              </div>
            </div>

            <div className="p-6 rounded-xl border border-border bg-card">
              <h2 className="font-semibold mb-4">Record Workflow</h2>
              
              {recording ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/20 text-destructive">
                    <div className="w-3 h-3 rounded-full bg-destructive animate-pulse" />
                    <span className="font-medium">Recording in progress</span>
                  </div>
                  
                  <div className="p-3 rounded-lg bg-background border border-border">
                    <p className="text-sm text-muted-foreground mb-2">Pairing Code</p>
                    <p className="text-2xl font-mono font-bold tracking-wider">{pairingCode}</p>
                  </div>
                  
                  <p className="text-xs text-muted-foreground">
                    Enter this code in the Matter Studio Helper app to connect.
                  </p>
                  
                  <Button className="w-full" variant="outline" onClick={handleStopRecording}>
                    <Square className="w-4 h-4 mr-2" />
                    Stop Recording
                  </Button>
                </div>
              ) : (
                <Button className="w-full glow-subtle" onClick={handleStartRecording} disabled={sessions.length === 0}>
                  <Play className="w-4 h-4 mr-2" />
                  Start Recording
                </Button>
              )}
              
              {sessions.length === 0 && (
                <p className="text-xs text-muted-foreground mt-3 text-center">
                  Connect a device first to enable recording
                </p>
              )}
            </div>

            {sessions.length > 0 && (
              <div className="p-4 rounded-xl border border-border bg-card">
                <h3 className="font-medium mb-3">Connected Devices</h3>
                <div className="space-y-2">
                  {sessions.map((session) => (
                    <div 
                      key={session.id}
                      className="flex items-center justify-between p-2 rounded bg-background"
                    >
                      <div className="flex items-center gap-2">
                        <Monitor className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">{session.device_name || 'Unknown Device'}</span>
                      </div>
                      <Badge variant={session.status === 'connected' ? 'default' : 'secondary'}>
                        {session.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Center - Trace Viewer */}
          <div className="lg:col-span-2">
            <div className="p-6 rounded-xl border border-border bg-card">
              <h2 className="font-semibold mb-4">Recorded Traces</h2>
              
              {traces.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-border rounded-lg">
                  <MousePointer className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground mb-2">No recordings yet</p>
                  <p className="text-xs text-muted-foreground">
                    Record a workflow to see it here
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {traces.map((trace) => (
                    <div 
                      key={trace.id}
                      className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                        selectedTrace?.id === trace.id 
                          ? 'border-primary bg-primary/5' 
                          : 'border-border hover:border-primary/30'
                      }`}
                      onClick={() => {
                        setSelectedTrace(trace)
                        loadTraceEvents(trace.id)
                      }}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="font-medium">{trace.title || 'Untitled Trace'}</h3>
                          <p className="text-sm text-muted-foreground">
                            {trace.app_name || 'Unknown app'}
                          </p>
                        </div>
                        <Badge variant={trace.status === 'completed' ? 'default' : 'secondary'}>
                          {trace.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>{formatRelativeTime(trace.created_at)}</span>
                        {trace.raw_trace && (
                          <span>{(trace.raw_trace as any).events?.length || 0} events</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selectedTrace && (
              <div className="mt-6 p-6 rounded-xl border border-border bg-card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold">Trace Events</h2>
                  <Button variant="outline" size="sm">
                    <Zap className="w-4 h-4 mr-1" />
                    Convert to Workflow
                  </Button>
                </div>

                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {traceEvents.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No events recorded</p>
                  ) : (
                    traceEvents.map((event) => (
                      <div 
                        key={event.id}
                        className="flex items-start gap-3 p-3 rounded bg-background"
                      >
                        {event.event_type === 'click' ? (
                          <MousePointer className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                        ) : event.event_type === 'type' ? (
                          <Keyboard className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                        ) : event.event_type === 'screenshot' ? (
                          <Camera className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
                        ) : (
                          <Link2 className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium capitalize">{event.event_type}</span>
                            {event.masked && (
                              <Badge variant="outline" className="text-xs">
                                <AlertTriangle className="w-3 h-3 mr-1" />
                                Sensitive
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {event.app_name} • {event.window_title}
                          </p>
                          {event.text_value && (
                            <p className="text-sm mt-1 font-mono bg-muted p-1 rounded">
                              {event.masked ? '••••••••' : event.text_value}
                            </p>
                          )}
                          {event.x !== null && event.y !== null && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Coordinates: ({event.x}, {event.y})
                            </p>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {formatRelativeTime(event.created_at)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            <div className="mt-6 p-4 rounded-xl border border-yellow-500/30 bg-yellow-500/10">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-yellow-500 shrink-0" />
                <div>
                  <h3 className="font-semibold mb-1">Desktop Automation is More Sensitive</h3>
                  <p className="text-sm text-muted-foreground mb-2">
                    Unlike browser workflows, desktop automation interacts with your actual computer. 
                    Recording is always visible and can be stopped instantly.
                  </p>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    <li>• Recording indicator is always visible while active</li>
                    <li>• You can stop recording at any time</li>
                    <li>• Sensitive data (passwords, etc.) is automatically masked</li>
                    <li>• Never automate purchases or irreversible actions without approval</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}