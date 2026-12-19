# Session validation

The example storefront calls `GET /v1/session` before allowing a request on behalf of a user. Use this guide to interpret the response recorded by the gateway.

## Troubleshoot a rejection

Look for the validation request in the same environment and time window as the failed storefront request. Match the request ID before comparing status codes.

| Response | Meaning in this example    | Next step                                                                                    |
| -------- | -------------------------- | -------------------------------------------------------------------------------------------- |
| 204      | Active session             | Inspect the next service in the trace.                                                       |
| 401      | Missing or expired session | Check whether the user has signed in again and whether the gateway forwarded authentication. |

A missing response can also mean that the call timed out. Check the gateway trace before treating it as an authentication failure.

## Read the contract

Open **APIs** and search for `session-validation`. Inspect the OpenAPI definition and check the operation named `validateSession`. The contract belongs to Security. Platform owns the gateway that consumes it.

## Prepare a handoff

Record the timestamp, environment, request ID and response code. Never attach a session token to a report. Include the contract version so the receiving team can compare the observed behavior with the expected response.

Return to the [gateway overview](index.md) for related services.
