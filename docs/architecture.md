# Automation Framework Architecture
This architecture is fixed.

It defines the only valid structure of the automation framework.

All future implementations must follow this architecture.

Do not redesign or extend the architecture unless explicitly requested by the developer.

AI must adapt to the architecture.

The architecture must never adapt to AI.
## Goal

Simple Playwright automation framework.

AI is a development assistant only.

AI is NOT part of runtime.

---

# Architecture

Requirement
    ↓
Test Specification
    ↓
Workflow
    ↓
UI (Page Object)
    ↓
Playwright
    ↓
Execution

---

# Responsibilities

### Test
- Represent business scenarios only.
- Read like business tests.
- Call Workflow methods only.
- Never interact with Playwright locators.
- Never contain UI implementation.
- Never access UI objects directly.

---

### Workflow
- Implement business flows.
- Coordinate one or more UI objects (Page Objects / Components).
- One method = one business action.
- Reusable.
- Must not duplicate business logic.
- May call multiple UI objects.

---

### UI (Page Objects / Components)
- Contain Playwright locators.
- Contain UI interactions (`click`, `fill`, `select`, `wait`...).
- Contain wait logic.
- Contain small helper methods and assertions for reusable UI states (if defined).
- Must NOT contain business logic.
- Must NOT know about business scenarios or test cases.

---

## Core Rules

- Prefer reuse.
- Avoid unnecessary abstraction.
- No runtime AI.
- Developer owns all source code.

- Tests NEVER call Playwright.
- Tests NEVER access UI directly.
- Workflow CAN call multiple UI objects.
- UI NEVER contains business logic.
- UI NEVER knows about test cases.
- AI NEVER participates in runtime.
- AI ONLY assists developers during development or failure analysis.
