# Bastion

Bastion screens supplier bills before approval. This demo models Phase 1 of the product: an accounting approval gate, not a bank connection or payment rail.

## Run locally

Use Node 24 and npm. After the initial dependency installation the demo has no external service dependencies.

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run preview -- --host 0.0.0.0 --port 4173 --strictPort
```

Open <http://localhost:4173>. For the pitch, open **Hartwell Industrial Ltd** on the overview: the illustrative £68,000 Coventry invoice is on hold. Walk through the five signals, then simulate SMS and email to the supplier on file. Record the supplier's decision or escalate to Priya Shah. No money or messages are sent. **Check an invoice** loads the same example into the live scorer, and **Payee network** displays the resulting known-good records, not the bank details submitted on the suspect invoice.

All data and company-number associations are fictional. Changes reset on refresh. The scorer uses amount history (not timing or frequency), a demo company-name record, and domain similarity rather than email authentication. Average check time measures this browser only. The payee network computes plain SHA-256 for the demonstration and requires localhost or HTTPS; hashing low-entropy bank details alone is not sufficient protection for a real shared network.
