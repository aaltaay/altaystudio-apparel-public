/**
 * Protected Routes Configuration
 *
 * Routes listed here are completely protected from:
 * - Analytics tracking
 * - Database logging
 * - Search engine indexing
 */

const protectedRoutes = [
  '/admin',
  '/admin/*',
  '/dashboard',
  '/dashboard/*',
  '/email-test',
  '/checkout-success',
  '/order/*',
];

/**
 * Check if a given path matches any protected route pattern
 */
export function isProtectedRoute(path: string): boolean {
  return protectedRoutes.some(pattern => {
    if (pattern.endsWith('/*')) {
      const prefix = pattern.slice(0, -2);
      return path === prefix || path.startsWith(prefix + '/');
    }
    return path === pattern;
  });
}

/**
 * Get all protected route patterns (for robots.txt, etc.)
 */
export function getProtectedRoutes(): string[] {
  return [...protectedRoutes];
}
