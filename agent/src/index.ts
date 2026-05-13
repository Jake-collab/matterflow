/**
 * Matter Agent - Main entry point
 * Polls for queued workflows and executes them
 */

import { createClient } from '@supabase/supabase-js'
import { WorkflowExecutor } from './executor'

// Environment configuration
const SUPABASE_URL = process.env.SUPABASE_URL || ''
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
const AGENT_CONCURRENCY = parseInt(process.env.AGENT_CONCURRENCY || '1')

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing required environment variables: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

// Create Supabase client with service role key
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false }
})

async function pollForWorkflows() {
  console.log(`[Agent] Polling for workflows (concurrency: ${AGENT_CONCURRENCY})`)
  
  // Find a queued or failed workflow to claim
  const { data: workflow, error } = await supabase
    .from('workflows')
    .select('*')
    .in('status', ['queued', 'failed'])
    .order('created_at', { ascending: true })
    .limit(1)
    .single()

  if (error || !workflow) {
    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      console.error('[Agent] Error fetching workflow:', error)
    }
    return null
  }

  return workflow
}

async function claimWorkflow(workflowId: string) {
  // Mark workflow as planning
  const { error } = await supabase
    .from('workflows')
    .update({ status: 'planning', updated_at: new Date().toISOString() })
    .eq('id', workflowId)

  if (error) {
    console.error('[Agent] Error claiming workflow:', error)
    return false
  }
  return true
}

async function runAgentLoop() {
  while (true) {
    try {
      // Poll for workflows
      const workflow = await pollForWorkflows()
      
      if (!workflow) {
        // Wait before polling again
        await new Promise(resolve => setTimeout(resolve, 5000))
        continue
      }

      console.log(`[Agent] Found workflow: ${workflow.id}`)
      
      // Claim the workflow
      const claimed = await claimWorkflow(workflow.id)
      if (!claimed) {
        continue
      }

      // Execute the workflow
      const executor = new WorkflowExecutor(supabase, workflow)
      await executor.execute()

    } catch (error) {
      console.error('[Agent] Error in agent loop:', error)
      await new Promise(resolve => setTimeout(resolve, 10000))
    }
  }
}

// Start the agent
console.log('[Agent] Starting Matter agent...')
runAgentLoop()
  .catch(error => {
    console.error('[Agent] Fatal error:', error)
    process.exit(1)
  })