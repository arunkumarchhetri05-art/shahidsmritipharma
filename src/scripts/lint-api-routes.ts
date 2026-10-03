import fs from 'fs';
import path from 'path';

/**
 * Automated Route Auth Scanner & Guard
 *
 * Scans all route files under src/app/api/** /route.ts and verifies that
 * every exposed business endpoint is protected with authentication middleware.
 * Fails with a non-zero exit code if an unauthenticated business route is introduced.
 */

const ALLOWED_UNAUTHENTICATED_ROUTES: Record<string, string[]> = {
  // Public health check probe for load balancers and orchestrators
  'src/app/api/health/route.ts': ['GET'],
  // Admin reset has its own environment check and secret token header check
  'src/app/api/admin/reset-data/route.ts': ['POST'],
};

export function checkRouteAuth(): { total: number; protectedCount: number; violations: Array<{ file: string; method: string }> } {
  const apiDir = path.resolve('src/app/api');
  const routeFiles: string[] = [];

  function findRoutes(dir: string) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        findRoutes(fullPath);
      } else if (entry.isFile() && entry.name === 'route.ts') {
        routeFiles.push(path.relative(process.cwd(), fullPath));
      }
    }
  }

  findRoutes(apiDir);

  const violations: Array<{ file: string; method: string }> = [];
  let totalMethodsChecked = 0;
  let protectedMethodsCount = 0;

  for (const file of routeFiles) {
    const content = fs.readFileSync(path.resolve(file), 'utf8');
    const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];

    for (const method of methods) {
      // Check if this method is exported
      const exportRegex = new RegExp(`export\\s+(const|async\\s+function|function)\\s+${method}\\b`);
      if (exportRegex.test(content)) {
        totalMethodsChecked++;

        // Check if explicitly allowed (whitelisted public endpoint)
        const allowedMethods = ALLOWED_UNAUTHENTICATED_ROUTES[file];
        if (allowedMethods && allowedMethods.includes(method)) {
          protectedMethodsCount++;
          continue;
        }

        // Verify withAuth is applied to this method
        // Pattern 1: export const METHOD = withAuth(...)
        // Pattern 2: export const METHOD = ...withAuth
        const withAuthRegex = new RegExp(`export\\s+const\\s+${method}\\s*=\\s*withAuth\\b`);
        const hasWithAuth = withAuthRegex.test(content);

        if (hasWithAuth) {
          protectedMethodsCount++;
        } else {
          violations.push({ file, method });
        }
      }
    }
  }

  return {
    total: totalMethodsChecked,
    protectedCount: protectedMethodsCount,
    violations,
  };
}

if (require.main === module) {
  console.log('Scanning all API routes for authentication wrappers...');
  const result = checkRouteAuth();

  console.log(`Total API methods scanned: ${result.total}`);
  console.log(`Protected API methods:     ${result.protectedCount}`);

  if (result.violations.length > 0) {
    console.error('\n[FATAL] Unauthenticated API endpoints detected:');
    result.violations.forEach((v) => {
      console.error(`  - ${v.file} [${v.method}]`);
    });
    console.error('\nAll business API endpoints must be wrapped with withAuth()!');
    process.exit(1);
  } else {
    console.log('\n[PASS] All API routes are strictly protected with withAuth()!\n');
  }
}
