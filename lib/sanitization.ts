/**
 * Input sanitization utilities to prevent XSS and injection attacks
 */

// HTML entity encoding map
const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
  '/': '&#x2F;',
};

/**
 * Sanitize HTML to prevent XSS attacks
 * Encodes special characters that could be used in HTML injection
 */
export function sanitizeHTML(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  return input.replace(/[&<>"'/]/g, (char) => HTML_ENTITIES[char] || char);
}

/**
 * Sanitize for use in URLs
 * Removes potentially dangerous characters
 */
export function sanitizeURL(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  // Remove javascript:, data:, and other dangerous protocols
  const dangerous = /^(javascript|data|vbscript|file|about):/i;
  if (dangerous.test(input.trim())) {
    return '';
  }
  
  return encodeURI(input.trim());
}

/**
 * Sanitize filename
 * Removes path traversal attempts and dangerous characters
 */
export function sanitizeFilename(filename: string): string {
  if (!filename || typeof filename !== 'string') return '';
  
  return filename
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '') // Remove illegal characters
    .replace(/^\.+/, '') // Remove leading dots
    .replace(/\.{2,}/g, '.') // Replace multiple dots with single dot
    .replace(/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i, '_reserved_') // Avoid reserved names
    .substring(0, 255); // Limit length
}

/**
 * Sanitize for SQL-like queries (client-side prevention)
 * Note: Server should always use parameterized queries
 */
export function sanitizeQuery(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  return input
    .replace(/['";\\]/g, '') // Remove quotes and backslashes
    .replace(/--/g, '') // Remove SQL comments
    .replace(/\/\*/g, '') // Remove block comment start
    .replace(/\*\//g, '') // Remove block comment end
    .trim();
}

/**
 * Strip all HTML tags
 * Useful for plain text fields
 */
export function stripHTML(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  return input.replace(/<[^>]*>/g, '');
}

/**
 * Sanitize object recursively
 * Applies HTML sanitization to all string values
 */
export function sanitizeObject<T extends Record<string, any>>(obj: T): T {
  if (!obj || typeof obj !== 'object') return obj;
  
  const sanitized = { ...obj };
  
  for (const key in sanitized) {
    const value = sanitized[key];
    
    if (typeof value === 'string') {
      sanitized[key] = sanitizeHTML(value) as any;
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map((item: string) => 
        typeof item === 'string' ? sanitizeHTML(item) : 
        typeof item === 'object' ? sanitizeObject(item) : item
      ) as any;
    } else if (value && typeof value === 'object') {
      sanitized[key] = sanitizeObject(value);
    }
  }
  
  return sanitized;
}

/**
 * Sanitize for use in regular expressions
 * Escapes special regex characters
 */
export function sanitizeRegex(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Trim and normalize whitespace
 */
export function normalizeWhitespace(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  return input
    .trim()
    .replace(/\s+/g, ' ') // Replace multiple spaces with single space
    .replace(/[\r\n\t]/g, ' '); // Replace newlines and tabs with spaces
}

/**
 * Sanitize JSON input before parsing
 * Prevents prototype pollution and other JSON-based attacks
 */
export function sanitizeJSON(input: string): any {
  if (!input || typeof input !== 'string') return null;
  
  try {
    const parsed = JSON.parse(input);
    
    // Remove __proto__, constructor, and prototype properties
    const clean = (obj: any): any => {
      if (!obj || typeof obj !== 'object') return obj;
      
      if (Array.isArray(obj)) {
        return obj.map(clean);
      }
      
      const cleaned: Record<string, any> = {};
      for (const key in obj) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
          continue;
        }
        cleaned[key] = clean(obj[key]);
      }
      return cleaned;
    };
    
    return clean(parsed);
  } catch {
    return null;
  }
}

/**
 * Sanitize CSV data
 * Prevents CSV injection attacks
 */
export function sanitizeCSVCell(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  let sanitized = input;
  
  // If starts with dangerous characters, prepend single quote
  if (/^[=+@-]/.test(sanitized)) {
    sanitized = "'" + sanitized;
  }
  
  return sanitized;
}

/**
 * Comprehensive input sanitization
 * Applies multiple sanitization techniques
 */
export function sanitizeInput(input: string, options: {
  html?: boolean;
  trim?: boolean;
  maxLength?: number;
} = {}): string {
  if (!input || typeof input !== 'string') return '';
  
  let result = input;
  
  // Apply HTML sanitization if requested
  if (options.html !== false) {
    result = sanitizeHTML(result);
  }
  
  // Trim whitespace if requested
  if (options.trim !== false) {
    result = result.trim();
  }
  
  // Enforce max length if specified
  if (options.maxLength && result.length > options.maxLength) {
    result = result.substring(0, options.maxLength);
  }
  
  return result;
}
