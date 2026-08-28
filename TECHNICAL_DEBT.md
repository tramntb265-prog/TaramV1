# Technical Debt Register

Scope: architecture and framework evolution debt discovered during Add Client migration review.

## High Priority

1. Clients Manage capability not yet migrated to vertical slice pattern
- Status update: capability core + pagination + toggle column migrated.
- Remaining impact: address finder shared suite still legacy.
- Suggested stage: next Stage 2/3 cycle for address finder component slice.

2. Assertion responsibilities distributed outside verification layer
- Impact: higher coupling and duplicated validation behavior.
- Evidence: tests/shared/addressFinder.shared.ts, src/pages/clients/clientsManage.page.ts.
- Suggested stage: address finder migration slice + later compatibility cleanup.

3. Clients Manage shared suite reliability debt
- Impact: unstable full-spec regression when running shared suites in current environment.
- Evidence: intermittent menu readiness and data-dependent pagination state.
- Suggested stage: continue capability-scoped stabilization policy and explicit skip semantics for non-deterministic data-state prerequisites.

## Medium Priority

4. Contract adoption is uneven across capabilities
- Impact: mixed architecture limits consistency.
- Evidence: only Add Client currently uses operation/workflow/verification/resolver contract-oriented slice.
- Suggested stage: rollout capability by capability.

5. Contract signature alignment debt
- Impact: operation contract method signature breadth may not match all concrete implementations cleanly.
- Suggested stage: after 2-3 additional capability migrations, with explicit compatibility plan.

## Low Priority

6. Table component hygiene debt
- File: src/pages/components/table.component.ts
- Symptoms:
  - rowCount stored as unresolved count handle shape.
  - dead/commented blocks left in class.
- Impact: readability and maintainability risk.
- Suggested stage: dedicated non-functional cleanup after architecture rollout wave.

## Deferred by Design

1. Strategy extraction for Add Client
- Decision: intentionally deferred.
- Rationale: action branching remains small and readable in workflow.
- Trigger to revisit: materially different reusable execution sequences emerge.
