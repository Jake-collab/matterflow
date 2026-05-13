/**
 * Matter Agent - Files
 * Creates and uploads workflow output files
 */

import { SupabaseClient } from '@supabase/supabase-js'
import * as fs from 'fs'
import * as path from 'path'

export interface OutputFile {
  name: string
  content: string
  type: 'csv' | 'json' | 'txt' | 'md'
}

const BUCKET_NAME = process.env.SUPABASE_STORAGE_BUCKET || 'workflow-files'

export async function createOutputFile(
  supabase: SupabaseClient,
  workflowId: string,
  data: OutputFile
): Promise<string> {
  const { file_name, storage_path } = await saveToStorage(supabase, workflowId, data)
  
  // Create database record
  await supabase.from('workflow_files').insert({
    workflow_id: workflowId,
    file_name,
    file_type: data.type,
    storage_path
  })
  
  return storage_path
}

async function saveToStorage(
  supabase: SupabaseClient,
  workflowId: string,
  data: OutputFile
): Promise<{ file_name: string; storage_path: string }> {
  const timestamp = Date.now()
  const file_name = `${data.name}_${timestamp}.${data.type}`
  const storage_path = `${workflowId}/${file_name}`
  
  // Upload file to storage
  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(storage_path, data.content, {
      contentType: getContentType(data.type),
      upsert: false
    })
  
  if (error) {
    throw new Error(`Failed to upload file: ${error.message}`)
  }
  
  return { file_name, storage_path }
}

function getContentType(type: string): string {
  const types: Record<string, string> = {
    csv: 'text/csv',
    json: 'application/json',
    txt: 'text/plain',
    md: 'text/markdown'
  }
  return types[type] || 'text/plain'
}

export function formatAsCSV(data: Record<string, unknown>[]): string {
  if (data.length === 0) return ''
  
  const headers = Object.keys(data[0])
  const rows = data.map(row => 
    headers.map(h => {
      const value = row[h]
      if (value === null || value === undefined) return ''
      const str = String(value)
      // Escape quotes and wrap in quotes if contains comma
      if (str.includes(',') || str.includes('"')) {
        return `"${str.replace(/"/g, '""')}"`
      }
      return str
    }).join(',')
  )
  
  return [headers.join(','), ...rows].join('\n')
}

export function formatAsJSON(data: Record<string, unknown>[]): string {
  return JSON.stringify(data, null, 2)
}

export function formatAsMarkdown(
  title: string,
  data: Record<string, unknown>[]
): string {
  let md = `# ${title}\n\n`
  
  if (data.length === 0) {
    md += 'No data found.\n'
    return md
  }
  
  // Try to format as a table
  const headers = Object.keys(data[0])
  
  // Header row
  md += '| ' + headers.join(' | ') + ' |\n'
  md += '| ' + headers.map(() => '---').join(' | ') + ' |\n'
  
  // Data rows
  for (const row of data) {
    md += '| ' + headers.map(h => String(row[h] ?? '')).join(' | ') + ' |\n'
  }
  
  return md
}

export function generateSummaryMarkdown(
  goal: string,
  steps: { description: string; tool: string }[],
  results: Record<string, unknown>
): string {
  let md = `# Workflow Summary\n\n`
  md += `**Goal:** ${goal}\n\n`
  md += `**Completed:** ${new Date().toISOString()}\n\n`
  md += `## Steps Executed\n\n`
  
  for (let i = 0; i < steps.length; i++) {
    md += `${i + 1}. ${steps[i].description} (${steps[i].tool})\n`
  }
  
  md += `\n## Results\n\n`
  md += '```json\n'
  md += JSON.stringify(results, null, 2)
  md += '\n```\n'
  
  return md
}