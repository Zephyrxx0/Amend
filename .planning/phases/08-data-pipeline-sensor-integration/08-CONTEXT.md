# Phase 8 Context: Data Pipeline & Sensor Integration

## Decisions
- **Storage Strategy:** Store in PostgreSQL via Prisma (uses existing database, avoids Redis complexity, allows easy joins with Zone and Issue data).
- **Zone Mapping:** Use predefined center-points with a radius (matches current Haversine SQL pattern, simple and fast).
- **Error Handling & Fallbacks:** Serve stale data with a "last updated" timestamp on failure (keeps dashboard functional).
- **API Rate Limiting:** Implement basic exponential backoff on retries (safe and easy to build).

## Deferred Ideas
None.

## Canonical Refs
- [.planning/ROADMAP.md](file:///home/zeph/Code/Mend/.planning/ROADMAP.md)
