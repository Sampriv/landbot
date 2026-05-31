# AI Landlord MVP — scope and data model

## MVP scope

This hackathon slice delivers the **portfolio backbone** other agents can extend:

- **Properties** — name, address, type
- **Units** — bedrooms, rent, occupancy status per property
- **Tenants** — lease dates and contact info linked to units
- **Portfolio summary** — counts and monthly rent roll-up

Out of scope for this slice (claimed by other tasks): rent ledger, maintenance AI, messaging, lease OCR, compliance, vendors, owner analytics.

## Data model

```
Property
  id, name, address, type, createdAt

Unit
  id, propertyId → Property, label, bedrooms, bathrooms,
  rentCents, status (vacant | occupied | maintenance), createdAt

Tenant
  id, unitId → Unit, name, email, phone,
  leaseStart, leaseEnd, createdAt
```

## Persistence

JSON file at `data/landlord.json` — simple, inspectable, no external DB for the hackathon starter.

## API

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/summary` | Portfolio counts |
| GET/POST | `/api/properties` | List / create properties |
| GET/POST | `/api/units?propertyId=` | List / create units |
| GET/POST | `/api/tenants?unitId=` | List / create tenants |

## Extension points

- `lib/store.js` — swap JSON for Postgres/Supabase later
- `lib/models.js` — shared validation for AI agents writing records
- `/api/*` — hook maintenance, billing, and messaging tasks onto the same entities
