# Responsibility Map

This map defines current ownership by layer and highlights where ownership is still mixed.

## 1. Target Ownership (Reference: Add Client)

- Spec layer
  - Suite setup/teardown and testcase invocation.
  - No selector logic.
  - No business assertion branching.

- Operation layer
  - Orchestrates resolver + workflow + verification.
  - No selectors.
  - No assertion logic.
  - No runtime testcase mutation.

- Resolver layer
  - Runtime mutation/preparation of testcase input.
  - Deterministic and capability-local.

- Workflow layer
  - UI action sequence.
  - No assertion ownership.

- Verification layer
  - All assertions.
  - Outcome branching based on expected model.

- Page object layer
  - Locators and UI interactions only.
  - Compatibility helpers permitted while dependencies exist.

## 2. Current Ownership by Capability

### Add Client
- Ownership is aligned with target pattern.
- Resolver extracted and active.
- Verification branching centralized.

### Clients Manage
- Ownership is partially aligned:
  - Core CM001-CM011 flow uses operation/workflow/verification.
  - Shared suites still perform direct assertions.
  - Page object still contains compatibility assertion-oriented methods.
  - No resolver needed for current core behavior.

## 3. Boundary Rules to Preserve

- Operation must not own assertions.
- Workflow must not own assertions.
- Resolver must own runtime mutation.
- Page objects must not become business coordinators.
- Strategy must be evidence-based.

## 4. Compatibility Rules

- Preserve existing testcase IDs/scenario names during migration.
- Keep stable capability entrypoint while refactoring internals.
- Keep compatibility wrappers until no dependent call site remains.
