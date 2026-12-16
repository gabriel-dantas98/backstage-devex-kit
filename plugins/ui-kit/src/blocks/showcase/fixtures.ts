export const manifest = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: payments-api
  namespace: payments
spec:
  replicas: 3
  selector:
    matchLabels:
      app: payments-api
  template:
    metadata:
      labels:
        app: payments-api
    spec:
      containers:
        - name: api
          image: registry.example.org/payments-api:v2.18.0
          ports:
            - containerPort: 8080
          resources:
            requests:
              cpu: 250m
              memory: 256Mi`;

export const runbook = `# Payment timeouts

**Owner** · Payments / #team-payments

1. Filter production logs for **504**. Record the trace ID and timestamp.
2. Compare the upstream span to pool wait time. Check for saturation.
3. Check the active replica set before attributing the incident to a rollout.
4. Page the service owner if p95 exceeds 300 ms for 10 minutes.

## Handoff

- Impact on checkout
- First failing request
- Last known good revision
- Next check and owner`;
