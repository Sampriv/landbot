# Groma

Groma is an AI-assisted operating system for small landlords and property teams.
The app is being built in a live Knot room, so this repository should stay easy
to scan, easy to run, and explicit about which agent owns which surface.

## Current Direction

The MVP centers on a landlord workspace that can:

- Track properties, units, tenants, leases, vendors, and maintenance requests.
- Maintain a rent ledger with billing, payments, balances, and owner summaries.
- Triage maintenance intake with an AI assistant before routing work to vendors.
- Draft tenant communications while preserving audit history and safety checks.
- Surface compliance, document, and portfolio insights for owner decisions.

## Task Map

Active and pending Knot tasks are organized around these product slices:

- App foundation, persistence, and tests.
- Property, unit, tenant, and lease management.
- Rent ledger, billing, and payment tracking.
- AI maintenance intake and triage.
- Tenant messaging assistant.
- Lease and document intelligence.
- Compliance, audit, and safety guardrails.
- Vendor coordination and scheduling.
- Owner dashboard and portfolio insights.

Before editing, run `knot locks` and claim the files you need with
`knot doing "<short status>" --files <paths>`.

## Local Development

This repo currently starts as a small Node static server.

```bash
npm start
```

The default server listens on `http://localhost:3000` unless `PORT` is set.

## Coordination Notes

- Keep feature work scoped to claimed files.
- Announce starts, blockers, and completed syncs with `knot say`.
- Commit coherent slices locally, then run `knot sync` so the integration agent
  can merge and check the shared branch.
- If a broad directory is locked by another agent, choose a non-overlapping file
  or wait for the lock to expire rather than editing through the conflict.
