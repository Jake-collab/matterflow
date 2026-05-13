/**
 * Matter Agent - Planner
 * Converts user prompts into structured workflow plans
 */

import { callLLM } from './llm'

export interface PlanStep {
  description: string
  tool: string
  risk_level: 'low' | 'medium' | 'high'
  requires_approval: boolean
}

export interface WorkflowPlan {
  goal: string
  assumptions: string[]
  steps: PlanStep[]
  expected_outputs: string[]
}

const PLANNER_SYSTEM_PROMPT = `You are a workflow planner for an AI browser automation system.
Your task is to analyze user requests and create detailed execution plans.

Available tools:
- goto_url: Navigate to a URL
- click: Click an element
- type: Type text into an input
- press_key: Press a keyboard key
- select_option: Select from dropdown
- extract_text: Extract text from page
- extract_links: Extract all links
- extract_table: Extract table data
- screenshot: Take a screenshot
- wait: Wait for element or time
- scroll: Scroll up/down
- download_file: Download a file
- upload_file: Upload a file
- complete_step: Mark step complete
- request_user_approval: Request approval for sensitive action
- stop_with_error: Stop due to error

Risk levels:
- low: Navigation, reading, extraction
- medium: Form filling, clicking buttons
- high: Submitting forms, sending messages, making payments, account changes

Steps requiring approval:
- submit_form, send_message, payment, account_change, legal_form, medical_form, government_form

Output a JSON plan in this format:
{
  "goal": "What we're trying to accomplish",
  "assumptions": ["Any assumptions we're making"],
  "steps": [
    {
      "description": "Step description",
      "tool": "tool name",
      "risk_level": "low|medium|high",
      "requires_approval": true|false
    }
  ],
  "expected_outputs": ["What outputs we expect"]
}`

export async function planWorkflow(prompt: string, targetUrl?: string): Promise<WorkflowPlan> {
  let context = `User request: ${prompt}`
  
  if (targetUrl) {
    context += `\n\nTarget URL: ${targetUrl}`
  }

  const response = await callLLM([
    { role: 'system', content: PLANNER_SYSTEM_PROMPT },
    { role: 'user', content: context }
  ])

  try {
    // Try to parse the response as JSON
    const content = response.content
    const startIdx = content.indexOf('{')
    const endIdx = content.lastIndexOf('}') + 1
    
    if (startIdx >= 0 && endIdx > startIdx) {
      const jsonStr = content.substring(startIdx, endIdx)
      const plan = JSON.parse(jsonStr) as WorkflowPlan
      
      // Validate the plan structure
      if (!plan.goal || !plan.steps || !Array.isArray(plan.steps)) {
        throw new Error('Invalid plan structure')
      }
      
      return plan
    }
    
    throw new Error('No JSON found in response')
  } catch (error) {
    // If parsing fails, create a simple default plan
    console.warn('[Planner] Failed to parse LLM response, using default plan')
    
    return {
      goal: prompt,
      assumptions: ['Will navigate to target URL if provided', 'Will extract relevant information'],
      steps: targetUrl ? [
        {
          description: `Navigate to ${targetUrl}`,
          tool: 'goto_url',
          risk_level: 'low',
          requires_approval: false
        },
        {
          description: 'Extract page content',
          tool: 'extract_text',
          risk_level: 'low',
          requires_approval: false
        },
        {
          description: 'Take screenshot',
          tool: 'screenshot',
          risk_level: 'low',
          requires_approval: false
        }
      ] : [
        {
          description: 'Extract page content',
          tool: 'extract_text',
          risk_level: 'low',
          requires_approval: false
        }
      ],
      expected_outputs: ['Extracted data', 'Final summary']
    }
  }
}