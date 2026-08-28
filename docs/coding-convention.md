# Coding Convention

## General Principles

- Keep code readable.
- Avoid duplicated code.
- Avoid smart code.
- Prefer explicit code.
- Prefer reuse over creating new things.

---

## Naming

### Workflow
- Pattern: `{Action}{Entity}Workflow`
- Examples:
  - `AddClientWorkflow`
  - `EditClientWorkflow`
  - `DeleteClientWorkflow`

### UI (Page Objects / Components)
- Dialog: `{Action}{Entity}Dialog` → `AddClientDialog`
- Page: `{Entity}ListPage` / `{Entity}DetailPage` → `ClientListPage`
- Component: descriptive name → `Toast`, `Table`, `ConfirmDialog`

### Tests
- Pattern: `{action}-{entity}.spec.ts`
- Examples:
  - `add-client.spec.ts`
  - `edit-client.spec.ts`
  - `delete-client.spec.ts`

---

## Layer Rules (Quick Reference)

### Tests
- Small.
- Readable.
- Only call Workflow methods.

### Workflow
- Contains business actions.
- One method = one business action.
- Examples of method names:
  - `open()`
  - `fillMandatoryClient()`
  - `save()`
  - `verifyCreated()`

### UI
- Contains:
  - `click()`
  - `fill()`
  - `select()`
  - `wait()`
  - locators
- Never verify business logic.
