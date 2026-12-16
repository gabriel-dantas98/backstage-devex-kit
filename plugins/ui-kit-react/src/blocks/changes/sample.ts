import type { PullRequest } from './changes';

/** Fictional review data for the UI Kit and downstream examples. */
export const samplePullRequest: PullRequest = {
  repository: 'platform/payments-api',
  number: 1842,
  title: 'Roll out checkout retries behind a feature flag',
  state: 'open',
  author: 'Ana Costa',
  source: 'feat/checkout-retries',
  target: 'main',
  description:
    'Enable two retries for transient gateway failures. Start with 10% of checkout traffic and monitor payment latency before expanding the rollout.',
  checks: [
    { name: 'Unit tests', status: 'passed', detail: '186 passed' },
    { name: 'Build container', status: 'passed', detail: '1m 42s' },
    { name: 'Preview environment', status: 'running', detail: 'Deploying' },
  ],
  files: [
    {
      path: 'src/checkout/retry.ts',
      patch: `@@ -12,6 +12,9 @@ export function retryPolicy(order: Order) {
   const key = order.id;
-  const attempts = 1;
+  const enabled = flags.enabled('checkout-retries', key);
+  const attempts = enabled ? 3 : 1;
   return {
     attempts,
+    retryOn: [502, 503, 504],
+    backoffMs: 250,
   };
 }`,
    },
    {
      path: 'config/production.yaml',
      patch: `@@ -7,3 +7,5 @@ services:
   payments:
     timeoutMs: 1500
     flags:
+      checkout-retries:
+        percentage: 10`,
    },
    {
      path: 'tests/retry.test.ts',
      patch: `@@ -0,0 +1,5 @@
+it('retries transient gateway errors', () => {
+  const policy = retryPolicy(rolloutOrder);
+  expect(policy.attempts).toBe(3);
+  expect(policy.retryOn).toContain(503);
+});`,
    },
  ],
};
