/**
 * API Client with timeout and error handling
 */

export interface RequestOptions extends RequestInit {
  timeout?: number;
  retries?: number;
  retryDelay?: number;
}

export class APIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public response?: Response
  ) {
    super(message);
    this.name = 'APIError';
  }
}

export class TimeoutError extends Error {
  constructor(message: string = 'Request timeout') {
    super(message);
    this.name = 'TimeoutError';
  }
}

/**
 * Fetch with timeout support
 */
async function fetchWithTimeout(
  url: string,
  options: RequestOptions = {}
): Promise<Response> {
  const { timeout = 30000, ...fetchOptions } = options;
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(url, {
      ...fetchOptions,
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    return response;
  } catch (error: any) {
    clearTimeout(timeoutId);
    
    if (error.name === 'AbortError') {
      throw new TimeoutError(`Request to ${url} timed out after ${timeout}ms`);
    }
    
    throw error;
  }
}

/**
 * Retry logic for failed requests
 */
async function fetchWithRetry(
  url: string,
  options: RequestOptions = {}
): Promise<Response> {
  const { retries = 0, retryDelay = 1000, ...fetchOptions } = options;
  
  let lastError: Error;
  
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fetchWithTimeout(url, fetchOptions);
    } catch (error: any) {
      lastError = error;
      
      // Don't retry on timeout or client errors (4xx)
      if (error instanceof TimeoutError || 
          (error instanceof APIError && error.statusCode && error.statusCode < 500)) {
        throw error;
      }
      
      // Wait before retrying (exponential backoff)
      if (attempt < retries) {
        await new Promise(resolve => 
          setTimeout(resolve, retryDelay * Math.pow(2, attempt))
        );
      }
    }
  }
  
  throw lastError!;
}

/**
 * API Client class with built-in timeout, retries, and error handling
 */
export class APIClient {
  private baseURL: string;
  private defaultTimeout: number;
  private defaultRetries: number;
  private defaultHeaders: HeadersInit;
  
  constructor(config: {
    baseURL: string;
    timeout?: number;
    retries?: number;
    headers?: HeadersInit;
  }) {
    this.baseURL = config.baseURL;
    this.defaultTimeout = config.timeout || 30000;
    this.defaultRetries = config.retries || 0;
    this.defaultHeaders = config.headers || {
      'Content-Type': 'application/json',
    };
  }
  
  private async request<T>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    
    const requestOptions: RequestOptions = {
      timeout: this.defaultTimeout,
      retries: this.defaultRetries,
      headers: {
        ...this.defaultHeaders,
        ...options.headers,
      },
      ...options,
    };
    
    try {
      const response = await fetchWithRetry(url, requestOptions);
      
      // Handle non-OK responses
      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorData.message || errorMessage;
        } catch {
          // If response is not JSON, use default message
        }
        
        throw new APIError(errorMessage, response.status, response);
      }
      
      // Parse JSON response
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return await response.json();
      }
      
      // Return text for non-JSON responses
      return (await response.text()) as any;
    } catch (error: any) {
      // Re-throw our custom errors
      if (error instanceof APIError || error instanceof TimeoutError) {
        throw error;
      }
      
      // Wrap other errors
      throw new APIError(
        error.message || 'Network request failed',
        undefined,
        undefined
      );
    }
  }
  
  async get<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'GET',
    });
  }
  
  async post<T>(
    endpoint: string,
    data?: any,
    options?: RequestOptions
  ): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
  
  async put<T>(
    endpoint: string,
    data?: any,
    options?: RequestOptions
  ): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }
  
  async delete<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'DELETE',
    });
  }
  
  async patch<T>(
    endpoint: string,
    data?: any,
    options?: RequestOptions
  ): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }
}

/**
 * Create a configured API client instance
 */
export function createAPIClient(config?: {
  baseURL?: string;
  timeout?: number;
  retries?: number;
}): APIClient {
  return new APIClient({
    baseURL: config?.baseURL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
    timeout: config?.timeout || 30000,
    retries: config?.retries || 2,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

// Default client instance
export const apiClient = createAPIClient();
