/**
 * Query validation and security utilities for PostgreSQL MCP Server
 */

// Dangerous SQL patterns that should be restricted or monitored
const DANGEROUS_PATTERNS = [
  /;\s*(drop|truncate|delete\s+from|alter|create|grant|revoke)/i,
  /union\s+select/i,
  /information_schema\.tables/i,
  /pg_shadow|pg_user/i,
  /--.*$/gm,
  /\/\*[\s\S]*?\*\//g,
];

// Potentially risky operations that should be logged
const RISKY_PATTERNS = [
  /\bdelete\b/i,
  /\bupdate\b/i,
  /\binsert\b/i,
  /\bdrop\b/i,
  /\btruncate\b/i,
  /\balter\b/i,
];

export interface QueryValidationResult {
  isValid: boolean;
  isDangerous: boolean;
  isRisky: boolean;
  warnings: string[];
  errors: string[];
}

/**
 * Validate a SQL query for security and safety
 */
export function validateQuery(query: string): QueryValidationResult {
  const result: QueryValidationResult = {
    isValid: true,
    isDangerous: false,
    isRisky: false,
    warnings: [],
    errors: [],
  };

  // Basic validation
  if (!query || typeof query !== 'string') {
    result.isValid = false;
    result.errors.push('Query must be a non-empty string');
    return result;
  }

  const trimmedQuery = query.trim();
  if (trimmedQuery.length === 0) {
    result.isValid = false;
    result.errors.push('Query cannot be empty');
    return result;
  }

  // Check for dangerous patterns
  for (const pattern of DANGEROUS_PATTERNS) {
    if (pattern.test(trimmedQuery)) {
      result.isDangerous = true;
      result.errors.push(`Query contains potentially dangerous pattern: ${pattern.source}`);
    }
  }

  // Check for risky operations
  for (const pattern of RISKY_PATTERNS) {
    if (pattern.test(trimmedQuery)) {
      result.isRisky = true;
      result.warnings.push(`Query contains potentially risky operation: ${pattern.source}`);
    }
  }

  // Additional checks
  if (trimmedQuery.includes(';') && trimmedQuery.split(';').filter(s => s.trim()).length > 1) {
    result.warnings.push('Multiple statements detected in single query');
  }

  if (result.isDangerous) {
    result.isValid = false;
  }

  return result;
}

/**
 * Sanitize table and column names
 */
export function sanitizeIdentifier(identifier: string): string {
  // Remove any non-alphanumeric characters except underscore
  return identifier.replace(/[^a-zA-Z0-9_]/g, '');
}

/**
 * Check if a query is read-only
 */
export function isReadOnlyQuery(query: string): boolean {
  const trimmedQuery = query.trim().toLowerCase();
  return trimmedQuery.startsWith('select') || 
         trimmedQuery.startsWith('with') ||
         trimmedQuery.startsWith('show') ||
         trimmedQuery.startsWith('explain');
}

/**
 * Limit query result size to prevent memory issues
 */
export function shouldLimitResults(query: string): boolean {
  const trimmedQuery = query.trim().toLowerCase();
  
  // Check if query already has LIMIT clause
  const hasLimit = /\blimit\s+\d+/i.test(trimmedQuery);
  
  // If it's a SELECT without LIMIT, suggest limiting results
  return trimmedQuery.startsWith('select') && !hasLimit;
}

/**
 * Get recommended LIMIT for a query
 */
export function getRecommendedLimit(): number {
  return 1000; // Default limit for safety
}

/**
 * Validate query parameters
 */
export function validateParams(params: any[]): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (!Array.isArray(params)) {
    errors.push('Parameters must be an array');
    return { isValid: false, errors };
  }

  // Check for dangerous parameter values
  for (let i = 0; i < params.length; i++) {
    const param = params[i];
    
    // Convert to string for pattern checking
    const paramStr = String(param);
    
    // Check for SQL injection attempts in parameters
    if (paramStr.includes("'") || paramStr.includes('"') || paramStr.includes(';')) {
      errors.push(`Parameter ${i + 1} contains potentially dangerous characters`);
    }
    
    // Check for extremely long parameters
    if (paramStr.length > 10000) {
      errors.push(`Parameter ${i + 1} is too long (max 10000 characters)`);
    }
  }

  return { isValid: errors.length === 0, errors };
}