export interface ChatSuggestion {
  id: number
  title: string
  content: string
  created_at: string
  updated_at: string
}

export function sanitizeInput(input: unknown): string {
  
  if (typeof input !== 'string') {
    if (input === null || input === undefined) {
      return ''
    }
    return ''
  }

  let sanitized = input

  const dangerousTags = ['script', 'iframe', 'object', 'embed', 'style']
  dangerousTags.forEach(tag => {
    const regex = new RegExp(`<${tag}\\b[^<]*(?:(?!<\\/${tag}>)<[^<]*)*<\\/${tag}>`, 'gi')
    sanitized = sanitized.replace(regex, '')
  })
  
  sanitized = sanitized.replace(/<[^>]+>/g, '')
  sanitized = sanitized.replace(/javascript:/gi, '')
  sanitized = sanitized.replace(/vbscript:/gi, '')
  sanitized = sanitized.replace(/on\w+\s*=/gi, '')
  sanitized = sanitized.replace(/\0/g, '')
  
  // Trim whitespace
  return sanitized.trim()
}

export const validateInput = (input: string): { valid: boolean; error?: string } => {
  if (!input || input.trim().length === 0) {
    return { valid: false, error: "Input tidak boleh kosong" }
  }
  
  if (input.length > 500) {
    return { valid: false, error: "Input terlalu panjang (maksimal 500 karakter)" }
  }
  
  const dangerousPatterns = [
    { pattern: /<script/i, name: 'script tag' },
    { pattern: /<iframe/i, name: 'iframe tag' },
    { pattern: /javascript:/i, name: 'javascript protocol' },
    { pattern: /on\w+\s*=/i, name: 'event handler' },
    { pattern: /eval\s*\(/i, name: 'eval function' },
    { pattern: /<object/i, name: 'object tag' },
    { pattern: /<embed/i, name: 'embed tag' },
    { pattern: /vbscript:/i, name: 'vbscript protocol' },
    { pattern: /data:text\/html/i, name: 'data URI' },
  ]
  
  for (const { pattern, name } of dangerousPatterns) {
    if (pattern.test(input)) {
      return { valid: false, error: `Konten tidak valid terdeteksi (${name})` }
    }
  }
  
  return { valid: true }
}

export const validateResponseData = (data: any): boolean => {
  if (!data || typeof data !== 'object') return false
  
  if (Array.isArray(data)) return true
  if (data.results && Array.isArray(data.results)) return true
  
  return false
}

export const sanitizeSuggestion = (suggestion: any): ChatSuggestion | null => {
  if (!suggestion || typeof suggestion !== 'object') return null
  
  if (!suggestion.id || typeof suggestion.id !== 'number') return null
  if (!suggestion.content || typeof suggestion.content !== 'string') return null
  
  return {
    id: suggestion.id,
    title: sanitizeInput(String(suggestion.title || '')),
    content: sanitizeInput(suggestion.content),
    created_at: String(suggestion.created_at || ''),
    updated_at: String(suggestion.updated_at || ''),
  }
}