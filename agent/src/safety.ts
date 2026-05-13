/**
 * Matter Agent - Safety & Approval
 * Classifies actions and determines approval requirements
 */

const HIGH_RISK_ACTIONS = [
  'submit_form',
  'send_message',
  'payment',
  'account_change',
  'legal_form',
  'medical_form',
  'government_form',
  'purchase',
  'delete_account',
  'change_password'
]

const MEDIUM_RISK_ACTIONS = [
  'fill_form',
  'click',
  'type',
  'upload_file',
  'download_file'
]

export function classifyAction(tool: string): string {
  const toolLower = tool.toLowerCase()
  
  if (toolLower.includes('submit') || toolLower.includes('form')) return 'submit_form'
  if (toolLower.includes('send') || toolLower.includes('message')) return 'send_message'
  if (toolLower.includes('payment') || toolLower.includes('purchase')) return 'payment'
  if (toolLower.includes('account') || toolLower.includes('password')) return 'account_change'
  if (toolLower.includes('legal')) return 'legal_form'
  if (toolLower.includes('medical')) return 'medical_form'
  if (toolLower.includes('government')) return 'government_form'
  if (toolLower.includes('delete')) return 'delete'
  if (toolLower.includes('click')) return 'click'
  if (toolLower.includes('type') || toolLower.includes('fill')) return 'type'
  if (toolLower.includes('upload')) return 'upload_file'
  if (toolLower.includes('download')) return 'download_file'
  if (toolLower.includes('goto') || toolLower.includes('navigate')) return 'navigate'
  if (toolLower.includes('extract') || toolLower.includes('scrape')) return 'data_extraction'
  if (toolLower.includes('screenshot')) return 'screenshot'
  
  return 'navigation'
}

export function shouldRequireApproval(actionType: string): boolean {
  return HIGH_RISK_ACTIONS.includes(actionType.toLowerCase())
}

export function getRiskLevel(tool: string): 'low' | 'medium' | 'high' {
  const actionType = classifyAction(tool)
  
  if (HIGH_RISK_ACTIONS.includes(actionType)) return 'high'
  if (MEDIUM_RISK_ACTIONS.includes(actionType)) return 'medium'
  return 'low'
}

export function isBlockedAction(tool: string): boolean {
  // Actions that should never be performed automatically
  const toolLower = tool.toLowerCase()
  
  // These should always require explicit user approval
  const alwaysBlock = [
    'bypass_captcha',
    'evade_bot_detection',
    'hack',
    'exploit'
  ]
  
  return alwaysBlock.some(blocked => toolLower.includes(blocked))
}