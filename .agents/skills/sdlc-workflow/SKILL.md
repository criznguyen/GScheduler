---
name: sdlc-workflow
description: Multi-role SDLC workflow from user requirements through PO, Business BA, Architect, Technical BA, Dev teams, and QE. Use when user mentions SDLC, requirements, PO, BA, Architect, technical spec, phased development, yêu cầu, phân rã, kiến trúc, or handoff between roles.
---

# SDLC Workflow (Multi-Role)

Sequential workflow for approaching user requirements. Each phase produces docs/artifacts for the next. Apply when clarifying scope, breaking down features, or handing off between roles.

## Flow Overview

```
User Request → PO → Business BA → Architect → Technical BA → QE (docs) → Dev → QE (testing) → Deploy
```

**Determine current phase** before acting. If unsure, ask: "Which phase are we in?"

---

## Phase 0: User Request / Discovery

**Trigger**: New feature request, bug report, or requirement from stakeholder.
**Output**: Initial request logged, ready for PO.

## Phase 1: PO (Product Owner)

**Role**: Prioritize, clarify business value, create product docs.
**Deliverables**: Epic/Feature brief, user stories, acceptance criteria, priority, dependencies.
**Output**: `docs/sdlc/po/` — **Handoff to Business BA.**

## Phase 2: Business BA (Business Analyst)

**Role**: Break down from business perspective.
**Deliverables**: Business process flows, functional requirements, use cases, glossary.
**Output**: `docs/sdlc/ba/business/` — **Handoff to Architect.**

## Phase 3: Architect

**Role**: Design system architecture and technology choices.
**Deliverables**: System context, container diagram, ADRs, tech stack, cross-cutting concerns.
**Output**: `docs/sdlc/architecture/` — **Handoff to Technical BA.**

## Phase 4: Technical BA

**Role**: Translate business + architecture into implementable specs.
**Deliverables**: API specs, DB schema, team breakdown, acceptance criteria per ticket.
**Output**: `docs/sdlc/ba/technical/` — **Handoff to QE + Dev.**

## Phase 5a: QE (Docs phase)

**Role**: Create test plan, test cases before Dev implements.
**Deliverables**: Test plan, test cases.
**Output**: `docs/sdlc/qe/` — Ready for Dev to start implementation.

## Phase 5b: Dev Teams

**Trigger**: After QE docs complete. **Start implementation.**

**Roles**:
- **Tech Lead (15+ yrs)**: Decide tech stack, libraries; review & merge code. Docs: `docs/sdlc/dev/tech-lead/`
- **Senior Developer (10+ yrs)**: Implement features per spec. Docs: `docs/sdlc/dev/senior-developer/`

**Requirements**: Unit Test coverage **≥ 90%**.

**Output**: Code + unit tests. **Handoff to QE (testing).**

## Phase 6: QE (Testing phase)

**Trigger**: After Dev completes unit tests.
**Role**: Run tests, include **automation tests**, sign-off.
**Output**: Test report. **Handoff to Deploy.**

## Phase 7: Deploy & Maintenance

**Role**: Release, monitor, iterate.

## Quick Phase Checklist

| Phase | Role | Key Output |
|-------|------|------------|
| 0 | Discovery | Raw request |
| 1 | PO | PRD, user stories |
| 2 | Business BA | FRS, process flows |
| 3 | Architect | ADRs, system diagrams |
| 4 | Technical BA | API specs, tech breakdown |
| 5a | QE (docs) | Test plan, test cases |
| 5b | Dev | Code, unit tests (≥90%) |
| 6 | QE (testing) | Automation + manual, sign-off |
| 7 | Ops | Deploy, monitor |

See reference.md for templates.
