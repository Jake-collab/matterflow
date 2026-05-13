/**
 * Matter Agent - Executor
 * Executes workflow plans step by step
 */

import { SupabaseClient } from '@supabase/supabase-js'
import { planWorkflow, WorkflowPlan, PlanStep } from './planner'
import { BrowserAutomation } from './browser'
import { classifyAction, shouldRequireApproval } from './safety'
import { createLLMClient } from './llm'

interface Workflow {
  id: string
  user_id: string
  title: string | null
  prompt: string
  target_url: string | null
  status: string
  requires_approval: boolean
  final_summary: string | null
  error_message: string | null
  created_at: string
}

export class WorkflowExecutor {
  private supabase: SupabaseClient
  private workflow: Workflow
  private plan: WorkflowPlan | null = null
  private browser: BrowserAutomation | null = null

  constructor(supabase: SupabaseClient, workflow: Workflow) {
    this.supabase = supabase
    this.workflow = workflow
  }

  async execute() {
    try {
      console.log(`[Executor] Starting workflow ${this.workflow.id}`)

      // Update status to running
      await this.updateWorkflowStatus('running')

      // Create initial event
      await this.addEvent('system', `Starting workflow execution`)
      await this.addEvent('user', this.workflow.prompt)

      // Create the plan
      await this.addEvent('system', 'Creating execution plan...')
      this.plan = await planWorkflow(this.workflow.prompt, this.workflow.target_url || undefined)
      
      await this.addEvent('system', `Goal: ${this.plan.goal}`)
      await this.addEvent('system', `Steps: ${this.plan.steps.length}`)

      // Start browser session
      this.browser = new BrowserAutomation()
      await this.browser.launch()

      if (this.workflow.target_url) {
        await this.browser.goto(this.workflow.target_url)
      }

      // Execute each step
      for (let i = 0; i < this.plan.steps.length; i++) {
        const step = this.plan.steps[i]
        console.log(`[Executor] Executing step ${i + 1}: ${step.description}`)

        // Create step record
        const stepRecord = await this.createStep(i + 1, step.description, step.tool)

        try {
          // Check if approval is required
          const actionType = classifyAction(step.tool)
          if (step.requires_approval || shouldRequireApproval(actionType)) {
            if (this.workflow.requires_approval) {
              // Request user approval
              await this.updateWorkflowStatus('needs_approval')
              
              await this.addEvent('system', `Requesting approval for: ${step.description}`)

              await this.createApprovalRequest(
                actionType,
                step.description,
                { step: i + 1, tool: step.tool }
              )

              // Wait for approval
              await this.waitForApproval(stepRecord.id)

              // If rejected, stop
              if (this.workflow.status === 'stopped') {
                await this.addEvent('system', 'Workflow stopped by user')
                return
              }
            }
          }

          // Execute the step
          await this.updateStepStatus(stepRecord.id, 'running')

          const result = await this.executeStep(step, this.browser)

          await this.updateStepStatus(stepRecord.id, 'completed', result)
          await this.addEvent('assistant', `Completed: ${step.description}`)

        } catch (error: any) {
          await this.updateStepStatus(stepRecord.id, 'failed', undefined, error.message)
          await this.addEvent('system', `Error: ${error.message}`)
          throw error
        }
      }

      // Generate final summary
      await this.addEvent('system', 'Generating final summary...')
      const summary = await this.generateFinalSummary()

      await this.updateWorkflowFinalSummary(summary)
      await this.addEvent('system', 'Workflow completed')

      // Update status
      await this.updateWorkflowStatus('completed')

      console.log(`[Executor] Workflow ${this.workflow.id} completed`)

    } catch (error: any) {
      console.error(`[Executor] Workflow failed:`, error.message)
      
      await this.updateWorkflowStatus('failed', error.message)
      await this.addEvent('system', `Workflow failed: ${error.message}`)
      
    } finally {
      // Cleanup browser
      if (this.browser) {
        await this.browser.close()
      }
    }
  }

  private async executeStep(step: PlanStep, browser: BrowserAutomation): Promise<Record<string, unknown>> {
    switch (step.tool) {
      case 'goto_url':
        if (step.description.includes('http')) {
          const urlMatch = step.description.match(/https?:\/\/[^\s]+/)
          if (urlMatch) {
            await browser.goto(urlMatch[0])
          }
        }
        break

      case 'extract_text':
        return { text: await browser.extractText() }

      case 'extract_links':
        return { links: await browser.extractLinks() }

      case 'extract_table':
        return { table: await browser.extractTable() }

      case 'screenshot':
        return { screenshot: await browser.screenshot() }

      case 'click':
        // Would need selector from step description
        break

      case 'type':
        // Would need text from step description
        break

      case 'scroll':
        await browser.scroll('down')
        break

      case 'wait':
        await browser.wait(1000)
        break

      default:
        console.log(`[Executor] Unknown tool: ${step.tool}`)
    }

    return { success: true }
  }

  private async generateFinalSummary(): Promise<string> {
    const prompt = `Generate a summary of the workflow goal and results.
    
Goal: ${this.plan?.goal || this.workflow.prompt}
Steps executed: ${this.plan?.steps.length || 0}
Expected outputs: ${this.plan?.expected_outputs.join(', ') || 'N/A'}`

    try {
      const llm = createLLMClient()
      const response = await llm.chat.completions.create({
        model: process.env.LLM_MODEL || 'gpt-4',
        messages: [
          { role: 'system', content: 'Generate a concise summary of the workflow execution.' },
          { role: 'user', content: prompt }
        ],
        max_tokens: 500
      })

      return response.choices[0]?.message?.content || 'Workflow completed successfully.'
    } catch (error) {
      console.warn('[Executor] LLM summary generation failed:', error)
      return 'Workflow completed. See action logs for details.'
    }
  }

  private async updateWorkflowStatus(status: string, errorMessage?: string) {
    await this.supabase
      .from('workflows')
      .update({ 
        status, 
        error_message: errorMessage || null,
        updated_at: new Date().toISOString() 
      })
      .eq('id', this.workflow.id)

    this.workflow.status = status
  }

  private async updateWorkflowFinalSummary(summary: string) {
    await this.supabase
      .from('workflows')
      .update({ 
        final_summary: summary,
        updated_at: new Date().toISOString() 
      })
      .eq('id', this.workflow.id)
  }

  private async addEvent(role: 'user' | 'assistant' | 'system', message: string) {
    await this.supabase
      .from('workflow_events')
      .insert({
        workflow_id: this.workflow.id,
        role,
        message,
        metadata: null
      })
  }

  private async createStep(stepNumber: number, description: string, type: string) {
    const { data, error } = await this.supabase
      .from('workflow_steps')
      .insert({
        workflow_id: this.workflow.id,
        step_number: stepNumber,
        type,
        description,
        status: 'pending',
        input: null,
        output: null
      })
      .select()
      .single()

    if (error) throw error
    return data
  }

  private async updateStepStatus(
    stepId: string, 
    status: string, 
    output?: Record<string, unknown>,
    errorMessage?: string
  ) {
    await this.supabase
      .from('workflow_steps')
      .update({ 
        status,
        output: output || null,
        error_message: errorMessage || null
      })
      .eq('id', stepId)
  }

  private async createApprovalRequest(
    actionType: string,
    description: string,
    payload: Record<string, unknown>
  ) {
    await this.supabase
      .from('approval_requests')
      .insert({
        workflow_id: this.workflow.id,
        action_type: actionType,
        description,
        payload,
        status: 'pending'
      })
  }

  private async waitForApproval(stepId: string) {
    // Poll for approval status
    while (true) {
      await new Promise(resolve => setTimeout(resolve, 2000))

      // Check the approval request status
      const { data } = await this.supabase
        .from('approval_requests')
        .select('*')
        .eq('workflow_id', this.workflow.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      if (!data) {
        // Check if workflow was stopped
        const { data: workflow } = await this.supabase
          .from('workflows')
          .select('status')
          .eq('id', this.workflow.id)
          .single()
        
        if (workflow?.status === 'needs_approval') {
          continue
        }
        break
      }
    }
  }
}