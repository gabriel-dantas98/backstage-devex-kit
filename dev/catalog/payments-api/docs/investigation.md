# Investigating failed payments

## Locate the trace

Open the service overview and inspect logs for the selected deployment. Follow the trace ID from a failed request. Compare the duration of the ledger span with the total request.

## Prepare a handoff

Include the environment, deployment revision, time window and trace ID. Omit session credentials and request payloads. A slow span is a lead for investigation, not proof of the cause.
