# Saa9vi Documentation and Baseline Reset

**Updated:** 1 December 2026  
**Decision authority:** [ADR-059 — Clean Baseline and Decision Governance](adr/adr-059-clean-baseline-and-decision-governance.md)

This directory distinguishes product intent, architecture decisions, implementation evidence and release readiness. The documents below are references for review; this reset does not claim all listed capabilities are implemented.

## Canonical starting points

- [Platform Story](product/platform-story.md)
- [Platform Capability Map](product/platform-capability-map.md)
- [Candidate V1 Story Baseline](product/v1-story-baseline.md)
- [ADR Register](adr/README.md)
- [ADR-059 — Clean Baseline and Decision Governance](adr/adr-059-clean-baseline-and-decision-governance.md)
- [ADR-058 — Vendure-Native Live Classrooms](adr/adr-058-vendure-native-live-classrooms.md)
- [Clean Rebuild Blueprint](architecture/clean-rebuild-blueprint.md)
- [Roadmap](implementation/roadmap.md)
- [Production Readiness](implementation/production-readiness.md)

## Authority rules

1. Product Story defines actor journeys and user outcomes.
2. Capability Map defines stable capability IDs and product vocabulary.
3. Accepted ADRs define durable architectural decisions.
4. Architecture contracts define cross-context ownership and integration rules.
5. Stories define independently testable outcomes.
6. Worklists define implementation tasks and status.
7. Production Readiness contains release evidence.

If documents conflict, do not silently pick the newest-looking file. Record the conflict and resolve it through ADR-059 change control. The beta repository retains historical and superseded documents; their existence is not evidence of current direction.

## Repository reset

The greenfield implementation strategy is a separate fresh Vendure repository. The existing repository remains the beta/reference source and is not destructively cleaned by this documentation reset.
