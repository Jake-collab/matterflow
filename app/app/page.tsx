'use client'

import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { Button } from '@/components/ui/button'
import { 
  Globe, 
  Bot, 
  Shield, 
  Zap, 
  FileText, 
  Download, 
  Play, 
  ChevronRight,
  CheckCircle,
  Layers,
  MousePointer,
  Search,
  BarChart3,
  Users,
  ShoppingCart,
  Settings,
  Target,
  TrendingUp,
  Clock,
  AlertTriangle,
  GraduationCap
} from 'lucide-react'

function AnimatedBrowserFrame() {
  return (
    <div className="browser-frame w-full max-w-3xl mx-auto">
      <div className="browser-toolbar">
        <div className="browser-dots">
          <div className="browser-dot bg-red-500" />
          <div className="browser-dot bg-yellow-500" />
          <div className="browser-dot bg-green-500" />
        </div>
        <div className="browser-url">https://example.com</div>
      </div>
      <div className="browser-content bg-white p-8 flex flex-col items-center justify-center min-h-[300px]">
        <div className="w-16 h-16 mb-4 rounded-full bg-blue-100 flex items-center justify-center">
          <Globe className="w-8 h-8 text-blue-600" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Example Domain</h3>
        <p className="text-gray-500 text-center max-w-md">
          AI browser is extracting the page content...
        </p>
        <div className="mt-4 flex items-center gap-2 text-sm text-gray-400">
          <div className="loading-dot w-2 h-2 rounded-full bg-blue-500" />
          <div className="loading-dot w-2 h-2 rounded-full bg-blue-500" />
          <div className="loading-dot w-2 h-2 rounded-full bg-blue-500" />
          <span className="ml-2">Processing</span>
        </div>
      </div>
    </div>
  )
}

function WorkflowStepCard({ number, title, description, icon: Icon }: { number: number; title: string; description: string; icon: React.ReactNode }) {
  return (
    <div className="relative">
      <div className="absolute -left-4 top-0 -translate-x-full pr-8 text-6xl font-bold text-primary/10">
        {number}
      </div>
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
          <span className="text-primary">{Icon}</span>
        </div>
        <div>
          <h3 className="text-lg font-semibold mb-2">{title}</h3>
          <p className="text-muted-foreground">{description}</p>
        </div>
      </div>
    </div>
  )
}

function UseCaseCard({ 
  icon: Icon, 
  title, 
  description 
}: { 
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <div className="p-6 rounded-2xl border border-border bg-card hover:border-primary/30 transition-all duration-300 group cursor-pointer">
      <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
        <span className="text-muted-foreground group-hover:text-primary transition-colors">{Icon}</span>
      </div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm">{description}</p>
    </div>
  )
}

function PricingCard({ 
  name, 
  price, 
  features, 
  highlighted = false 
}: { 
  name: string
  price: string
  features: string[]
  highlighted?: boolean
}) {
  return (
    <div className={`p-8 rounded-2xl border ${highlighted ? 'border-primary bg-primary/5' : 'border-border bg-card'}`}>
      <h3 className="text-lg font-semibold mb-2">{name}</h3>
      <div className="mb-6">
        <span className="text-4xl font-bold">{price}</span>
        {price !== 'Free' && <span className="text-muted-foreground">/month</span>}
      </div>
      <ul className="space-y-3 mb-8">
        {features.map((feature, i) => (
          <li key={i} className="flex items-center gap-2 text-sm">
            <CheckCircle className="w-4 h-4 text-primary shrink-0" />
            <span className="text-muted-foreground">{feature}</span>
          </li>
        ))}
      </ul>
      <Button className="w-full" variant={highlighted ? 'default' : 'outline'}>
        Get Started
      </Button>
    </div>
  )
}

export default function HomePage() {
  const { user, loading } = useAuth()

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Zap className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold">Matter</span>
          </Link>
          <div className="flex items-center gap-4">
            {!loading && (
              user ? (
                <Link href="/dashboard">
                  <Button variant="outline" size="sm">
                    Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/login">
                    <Button variant="ghost" size="sm">
                      Log in
                    </Button>
                  </Link>
                  <Link href="/signup">
                    <Button size="sm">
                      Sign up
                    </Button>
                  </Link>
                </>
              )
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h1 className="text-5xl md:text-7xl font-bold mb-6">
              <span className="gradient-text">Matter</span>
            </h1>
            <h2 className="text-2xl md:text-4xl font-semibold text-foreground mb-4">
              AI cloud workers for online workflows.
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              Describe the task. Matter opens a secure cloud browser, plans the workflow, executes actions online, and delivers the result.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              {!loading && user ? (
                <Link href="/workflows/new">
                  <Button size="lg" className="glow-primary">
                    <Play className="w-5 h-5 mr-2" />
                    Start a Workflow
                  </Button>
                </Link>
              ) : (
                <Link href="/signup">
                  <Button size="lg" className="glow-primary">
                    <Play className="w-5 h-5 mr-2" />
                    Get Started
                  </Button>
                </Link>
              )}
              <Button size="lg" variant="outline">
                <Play className="w-5 h-5 mr-2" />
                Watch Demo
              </Button>
            </div>
          </div>

          {/* Hero Visual */}
          <div className="mb-20">
            <AnimatedBrowserFrame />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-6 bg-secondary/30">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">How It Works</h2>
            <p className="text-muted-foreground">
              From intent to action in five simple steps
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
            <WorkflowStepCard 
              number={1}
              title="Describe Your Goal"
              description="Tell Matter what you want to accomplish in plain language. Research, extract data, fill forms, or complete tasks."
              icon={<FileText className="w-6 h-6" />}
            />
            <WorkflowStepCard 
              number={2}
              title="AI Creates a Plan"
              description="Matter analyzes your request and creates a step-by-step execution plan with approval checkpoints."
              icon={<Layers className="w-6 h-6" />}
            />
            <WorkflowStepCard 
              number={3}
              title="Browser Executes"
              description="An AI-controlled browser navigates websites, clicks, types, and extracts information autonomously."
              icon={<Bot className="w-6 h-6" />}
            />
            <WorkflowStepCard 
              number={4}
              title="Review & Approve"
              description="Matter pauses for sensitive actions. You approve form submissions, messages, or payments."
              icon={<Shield className="w-6 h-6" />}
            />
            <WorkflowStepCard 
              number={5}
              title="Get Results"
              description="Download extracted data, reports, generated files, or summarized findings."
              icon={<Download className="w-6 h-6" />}
            />
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Two Ways to Automate Work</h2>
            <p className="text-muted-foreground">
              Choose the right mode for your workflow
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            {/* Cloud Browser Mode */}
            <div className="p-8 rounded-2xl border border-primary/30 bg-card">
              <div className="flex items-center gap-3 mb-4">
                <Globe className="w-8 h-8 text-primary" />
                <h3 className="text-xl font-bold">Cloud Browser Worker</h3>
              </div>
              <p className="text-muted-foreground mb-6">
                AI-powered cloud browser that navigates websites, extracts data, fills forms, and completes online tasks autonomously.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <UseCaseCard 
                  icon={<Search className="w-5 h-5" />}
                  title="Research"
                  description="Find and compare information across websites"
                />
                <UseCaseCard 
                  icon={<FileText className="w-5 h-5" />}
                  title="Data Extraction"
                  description="Scrape tables, lists, and structured data"
                />
                <UseCaseCard 
                  icon={<MousePointer className="w-5 h-5" />}
                  title="Form Workflows"
                  description="Fill and submit forms automatically"
                />
                <UseCaseCard 
                  icon={<Settings className="w-5 h-5" />}
                  title="Admin Tasks"
                  description="Complete recurring online tasks"
                />
              </div>
            </div>

            {/* Desktop Mode */}
            <div className="p-8 rounded-2xl border border-border bg-card">
              <div className="flex items-center gap-3 mb-4">
                <Layers className="w-8 h-8 text-muted-foreground" />
                <h3 className="text-xl font-bold">Matter Studio</h3>
              </div>
              <p className="text-muted-foreground mb-6">
                Teach Matter workflows inside desktop software. Record actions once, then automate repetition.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <UseCaseCard 
                  icon={<Settings className="w-5 h-5" />}
                  title="Desktop Apps"
                  description="Work with downloaded software"
                />
                <UseCaseCard 
                  icon={<Users className="w-5 h-5" />}
                  title="Internal Tools"
                  description="Automate company workflows"
                />
                <UseCaseCard 
                  icon={<MousePointer className="w-5 h-5" />}
                  title="Teach by Demo"
                  description="Record once, replay anytime"
                />
                <UseCaseCard 
                  icon={<Zap className="w-5 h-5" />}
                  title="Workflows"
                  description="Convert traces to automations"
                />
              </div>
            </div>
          </div>

          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              Start with cloud browser. Desktop mode available for early access partners.
            </p>
          </div>
        </div>
      </section>

      {/* Safety Section */}
      <section className="py-20 px-6 bg-secondary/30">
        <div className="max-w-4xl mx-auto text-center">
          <Shield className="w-16 h-16 mx-auto mb-6 text-primary" />
          <h2 className="text-3xl font-bold mb-4">Safe & Transparent</h2>
          <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
            Matter runs in isolated cloud sessions with human oversight. Sensitive actions always require your approval. Every workflow is logged and audit-able.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl border border-border bg-card">
              <AlertTriangle className="w-8 h-8 mx-auto mb-3 text-yellow-500" />
              <h3 className="font-semibold mb-2">Approval Gates</h3>
              <p className="text-sm text-muted-foreground">
                Forms, payments, and messages need your explicit approval before execution.
              </p>
            </div>
            <div className="p-6 rounded-xl border border-border bg-card">
              <Clock className="w-8 h-8 mx-auto mb-3 text-blue-500" />
              <h3 className="font-semibold mb-2">Audit Logs</h3>
              <p className="text-sm text-muted-foreground">
                Every action is logged. Review what Matter did step by step.
              </p>
            </div>
            <div className="p-6 rounded-xl border border-border bg-card">
              <Shield className="w-8 h-8 mx-auto mb-3 text-green-500" />
              <h3 className="font-semibold mb-2">Isolated Sessions</h3>
              <p className="text-sm text-muted-foreground">
                Each workflow runs in its own secure browser context.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Simple Pricing</h2>
            <p className="text-muted-foreground">
              Start for free, upgrade when you need more
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <PricingCard 
              name="Free"
              price="Free"
              features={[
                '5 workflows/month',
                '10 minutes runtime',
                'Basic support',
                'Community access',
              ]}
            />
            <PricingCard 
              name="Pro"
              price="$29"
              features={[
                '100 workflows/month',
                '60 minutes runtime',
                'Priority support',
                'Advanced extraction',
                'Custom workflows',
              ]}
              highlighted
            />
            <PricingCard 
              name="Team"
              price="$99"
              features={[
                'Unlimited workflows',
                '300 minutes runtime',
                'Dedicated support',
                'Team workspace',
                'API access',
              ]}
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 bg-gradient-to-b from-primary/10 to-transparent">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">
            Turn Intent Into Action
          </h2>
          <p className="text-muted-foreground mb-8">
            Join thousands of users automating their online workflows with AI.
          </p>
          {!loading && user ? (
            <Link href="/workflows/new">
              <Button size="lg" className="glow-primary">
                <Play className="w-5 h-5 mr-2" />
                Start Your First Workflow
              </Button>
            </Link>
          ) : (
            <Link href="/signup">
              <Button size="lg" className="glow-primary">
                <Play className="w-5 h-5 mr-2" />
                Get Started Free
              </Button>
            </Link>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-border">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            <span className="font-semibold">Matter</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2024 Matter. AI cloud workers for online workflows.
          </p>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <Link href="#" className="hover:text-foreground transition-colors">Privacy</Link>
            <Link href="#" className="hover:text-foreground transition-colors">Terms</Link>
            <Link href="#" className="hover:text-foreground transition-colors">Docs</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}