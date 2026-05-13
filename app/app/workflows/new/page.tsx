'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase/browser'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Zap, ArrowLeft, Loader2, Globe } from 'lucide-react'

export default function NewWorkflowPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [prompt, setPrompt] = useState('')
  const [targetUrl, setTargetUrl] = useState('')
  const [requiresApproval, setRequiresApproval] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const supabase = createClient()

  if (!authLoading && !user) {
    router.push('/login')
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!prompt.trim()) {
      setError('Please describe what you want to accomplish')
      return
    }

    setLoading(true)
    setError('')

    try {
      const { data, error: insertError } = await supabase
        .from('workflows')
        .insert({
          user_id: user?.id,
          title: title || prompt.slice(0, 50) + '...',
          prompt,
          target_url: targetUrl || null,
          status: 'queued',
          requires_approval: requiresApproval,
        })
        .select()
        .single()

      if (insertError) throw insertError

      router.push(`/workflows/${data.id}`)
    } catch (err: any) {
      setError(err.message || 'Failed to create workflow')
      setLoading(false)
    }
  }

  if (authLoading) {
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
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <Zap className="w-6 h-6 text-primary-foreground" />
            </div>
          </div>
          <h1 className="text-2xl font-bold">Create New Workflow</h1>
          <p className="text-muted-foreground">
            Describe what you want to accomplish
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="p-3 rounded-lg bg-destructive/20 text-destructive text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-2">
              Title <span className="text-muted-foreground">(optional)</span>
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Research peptide clinics in Tampa"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              What do you want to accomplish?
            </label>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Research five Tampa peptide clinics and summarize their pricing, services, and reviews."
              className="min-h-[150px]"
              required
            />
            <p className="text-xs text-muted-foreground mt-2">
              Be specific about what you want. Include any requirements, constraints, or preferences.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Target URL <span className="text-muted-foreground">(optional)</span>
            </label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="url"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://example.com"
                className="pl-10"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              If there's a specific website you want the AI to work with
            </p>
          </div>

          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="requiresApproval"
              checked={requiresApproval}
              onChange={(e) => setRequiresApproval(e.target.checked)}
              className="mt-1 w-4 h-4 rounded border-border"
            />
            <div>
              <label htmlFor="requiresApproval" className="text-sm font-medium cursor-pointer">
                Require approval before sensitive actions
              </label>
              <p className="text-xs text-muted-foreground mt-1">
                Pause workflow when submitting forms, sending messages, or making payments
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 pt-4">
            <Link href="/dashboard">
              <Button type="button" variant="ghost">
                Cancel
              </Button>
            </Link>
            <Button type="submit" className="glow-subtle" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5 mr-2" />
                  Start Workflow
                </>
              )}
            </Button>
          </div>
        </form>
      </main>
    </div>
  )
}