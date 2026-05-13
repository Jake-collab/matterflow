/**
 * Matter Agent - LLM Wrapper
 * OpenAI-compatible API abstraction
 */

import OpenAI from 'openai'

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface LLMResponse {
  content: string
  usage?: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

export function createLLMClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY
  
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY not configured')
  }

  // Support different OpenAI-compatible endpoints
  const baseURL = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
  
  return new OpenAI({
    apiKey,
    baseURL,
    defaultQuery: {
      // Add any default query parameters
    },
    defaultHeaders: {
      // Add any default headers
    }
  })
}

export async function callLLM(messages: LLMMessage[]): Promise<LLMResponse> {
  const llm = createLLMClient()
  const model = process.env.LLM_MODEL || 'gpt-4'

  const response = await llm.chat.completions.create({
    model,
    messages: messages as any,
    temperature: 0.7,
    max_tokens: 2000
  })

  const choice = response.choices[0]
  if (!choice) {
    throw new Error('No completion choice returned')
  }

  return {
    content: choice.message.content || '',
    usage: response.usage ? {
      prompt_tokens: response.usage.prompt_tokens,
      completion_tokens: response.usage.completion_tokens,
      total_tokens: response.usage.total_tokens
    } : undefined
  }
}

// Specialized LLM functions
export async function planWorkflow(prompt: string): Promise<string> {
  const messages: LLMMessage[] = [
    {
      role: 'system',
      content: `You are a workflow planner. Create a JSON plan for executing a browser automation task.
      
Respond only with JSON in this format:
{"steps": [{"tool": "tool_name", "description": "step description"}]}`
    },
    {
      role: 'user',
      content: prompt
    }
  ]

  const response = await callLLM(messages)
  return response.content
}

export async function decideNextBrowserAction(
  context: string,
  goal: string,
  pageState: string
): Promise<{ action: string; params: Record<string, unknown> }> {
  const messages: LLMMessage[] = [
    {
      role: 'system',
      content: `You are a browser automation agent. Decide the next action based on the goal and current page state.
      
Available actions:
- goto_url: Navigate to a URL
- click: Click an element (provide selector)
- type: Type text (provide selector and text)
- extract_text: Extract text content
- extract_links: Extract all links
- screenshot: Take a screenshot
- wait: Wait (provide milliseconds)
- scroll: Scroll (provide direction)

Respond only with JSON:
{"action": "action_name", "params": {"param": "value"}}`
    },
    {
      role: 'user',
      content: `Goal: ${goal}\n\nPage state: ${pageState}\n\nContext: ${context}`
    }
  ]

  const response = await callLLM(messages)
  
  try {
    return JSON.parse(response.content)
  } catch {
    return { action: 'extract_text', params: {} }
  }
}

export async function summarizePage(content: string): Promise<string> {
  const messages: LLMMessage[] = [
    {
      role: 'system',
      content: 'Summarize the page content in 2-3 sentences.'
    },
    {
      role: 'user',
      content: content
    }
  ]

  const response = await callLLM(messages)
  return response.content
}

export async function extractStructuredData(
  content: string,
  schema: string
): Promise<Record<string, unknown>> {
  const messages: LLMMessage[] = [
    {
      role: 'system',
      content: `Extract data from the content according to this schema: ${schema}
      
Respond only with JSON.`
    },
    {
      role: 'user',
      content: content
    }
  ]

  const response = await callLLM(messages)
  
  try {
    return JSON.parse(response.content)
  } catch {
    return { error: 'Failed to parse structured data' }
  }
}

export async function generateFinalSummary(
  goal: string,
  extractedData: string
): Promise<string> {
  const messages: LLMMessage[] = [
    {
      role: 'system',
      content: 'Generate a concise summary of the workflow execution results.'
    },
    {
      role: 'user',
      content: `Goal: ${goal}\n\nExtracted data:\n${extractedData}`
    }
  ]

  const response = await callLLM(messages)
  return response.content
}