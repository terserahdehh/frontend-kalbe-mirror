import { sanitizeInput, validateInput, validateResponseData, sanitizeSuggestion } from '@/utils/security'

describe('Security Utilities', () => {
  describe('sanitizeInput', () => {
    it(' remove HTML tags', () => {
      const input = '<script>alert("XSS")</script>Hello'
      const result = sanitizeInput(input)
      expect(result).toBe('Hello')
      expect(result).not.toContain('<script>')
    })

    it(' remove javascript: protocol', () => {
      const input = 'javascript:alert("XSS")'
      const result = sanitizeInput(input)
      expect(result).not.toContain('javascript:')
    })

    it(' remove event handlers', () => {
      const input = 'Hello onclick=alert("XSS")'
      const result = sanitizeInput(input)
      expect(result).not.toContain('onclick=')
    })

    it(' remove null bytes', () => {
      const input = 'Hello\0World'
      const result = sanitizeInput(input)
      expect(result).not.toContain('\0')
    })

    it(' trim whitespace', () => {
      const input = '  Hello World  '
      const result = sanitizeInput(input)
      expect(result).toBe('Hello World')
    })

    it(' handle empty strings', () => {
      expect(sanitizeInput('')).toBe('')
    })

    it(' handle non-string inputs', () => {
      expect(sanitizeInput(null as any)).toBe('')
      expect(sanitizeInput(undefined as any)).toBe('')
      expect(sanitizeInput(123 as any)).toBe('')
    })

    it(' remove multiple HTML tags', () => {
      const input = '<div><span>Hello</span></div>'
      const result = sanitizeInput(input)
      expect(result).toBe('Hello')
    })

    it(' handle mixed case javascript protocol', () => {
      const input = 'JaVaScRiPt:alert("XSS")'
      const result = sanitizeInput(input)
      expect(result).not.toMatch(/javascript:/i)
    })
  })

  describe('validateInput', () => {
    it(' return valid for clean input', () => {
      const input = 'This is a clean suggestion'
      const result = validateInput(input)
      expect(result.valid).toBe(true)
      expect(result.error).toBeUndefined()
    })

    it(' reject empty strings', () => {
      const result = validateInput('')
      expect(result.valid).toBe(false)
      expect(result.error).toContain('kosong')
    })

    it(' reject whitespace-only strings', () => {
      const result = validateInput('   ')
      expect(result.valid).toBe(false)
      expect(result.error).toContain('kosong')
    })

    it(' reject strings longer than 500 characters', () => {
      const input = 'a'.repeat(501)
      const result = validateInput(input)
      expect(result.valid).toBe(false)
      expect(result.error).toContain('panjang')
    })

    it(' detect script tags', () => {
      const input = '<script>alert("XSS")</script>'
      const result = validateInput(input)
      expect(result.valid).toBe(false)
      expect(result.error).toContain('tidak valid')
    })

    it(' detect iframe tags', () => {
      const input = '<iframe src="evil.com"></iframe>'
      const result = validateInput(input)
      expect(result.valid).toBe(false)
    })

    it(' detect javascript protocol (case insensitive)', () => {
      const input = 'javascript:alert("XSS")'
      const result = validateInput(input)
      expect(result.valid).toBe(false)
    })

    it(' detect event handlers', () => {
      const input = 'Hello onclick=alert("XSS")'
      const result = validateInput(input)
      expect(result.valid).toBe(false)
    })

    it(' detect eval function', () => {
      const input = 'eval(maliciousCode)'
      const result = validateInput(input)
      expect(result.valid).toBe(false)
    })

    it(' detect object tags', () => {
      const input = '<object data="evil.swf"></object>'
      const result = validateInput(input)
      expect(result.valid).toBe(false)
    })

    it(' detect embed tags', () => {
      const input = '<embed src="evil.swf">'
      const result = validateInput(input)
      expect(result.valid).toBe(false)
    })

    it(' detect vbscript protocol', () => {
      const input = 'vbscript:msgbox("XSS")'
      const result = validateInput(input)
      expect(result.valid).toBe(false)
    })

    it(' detect data URIs with HTML', () => {
      const input = 'data:text/html,<script>alert("XSS")</script>'
      const result = validateInput(input)
      expect(result.valid).toBe(false)
    })

    it(' accept strings exactly 500 characters', () => {
      const input = 'a'.repeat(500)
      const result = validateInput(input)
      expect(result.valid).toBe(true)
    })
  })

  describe('validateResponseData', () => {
    it(' return true for plain arrays', () => {
      const data = [{ id: 1, content: 'test' }]
      expect(validateResponseData(data)).toBe(true)
    })

    it(' return true for DRF paginated responses', () => {
      const data = { results: [{ id: 1, content: 'test' }], count: 1 }
      expect(validateResponseData(data)).toBe(true)
    })

    it(' return false for null', () => {
      expect(validateResponseData(null)).toBe(false)
    })

    it(' return false for undefined', () => {
      expect(validateResponseData(undefined)).toBe(false)
    })

    it(' return false for non-object types', () => {
      expect(validateResponseData('string')).toBe(false)
      expect(validateResponseData(123)).toBe(false)
    })

    it(' return false for objects without results or array structure', () => {
      const data = { data: [{ id: 1 }] }
      expect(validateResponseData(data)).toBe(false)
    })

    it(' return false if results is not an array', () => {
      const data = { results: 'not an array' }
      expect(validateResponseData(data)).toBe(false)
    })
  })

  describe('sanitizeSuggestion', () => {
    it(' sanitize a valid suggestion object', () => {
      const input = {
        id: 1,
        title: '<script>XSS</script>Title',
        content: '<b>Content</b>',
        created_at: '2024-01-01',
        updated_at: '2024-01-02'
      }
      const result = sanitizeSuggestion(input)
      expect(result).not.toBeNull()
      expect(result?.id).toBe(1)
      expect(result?.title).toBe('Title')
      expect(result?.content).toBe('Content')
    })

    it(' return null for non-object inputs', () => {
      expect(sanitizeSuggestion(null)).toBeNull()
      expect(sanitizeSuggestion(undefined)).toBeNull()
      expect(sanitizeSuggestion('string' as any)).toBeNull()
    })

    it(' return null if id is missing', () => {
      const input = { content: 'test' }
      expect(sanitizeSuggestion(input)).toBeNull()
    })

    it(' return null if id is not a number', () => {
      const input = { id: 'not-a-number', content: 'test' }
      expect(sanitizeSuggestion(input)).toBeNull()
    })

    it(' return null if content is missing', () => {
      const input = { id: 1 }
      expect(sanitizeSuggestion(input)).toBeNull()
    })

    it(' return null if content is not a string', () => {
      const input = { id: 1, content: 123 }
      expect(sanitizeSuggestion(input)).toBeNull()
    })

    it(' handle missing title by setting empty string', () => {
      const input = {
        id: 1,
        content: 'Content',
        created_at: '2024-01-01',
        updated_at: '2024-01-02'
      }
      const result = sanitizeSuggestion(input)
      expect(result?.title).toBe('')
    })

    it(' convert non-string dates to strings', () => {
      const input = {
        id: 1,
        content: 'Content',
        created_at: 123,
        updated_at: null
      }
      const result = sanitizeSuggestion(input)
      expect(typeof result?.created_at).toBe('string')
      expect(typeof result?.updated_at).toBe('string')
    })
  })
})