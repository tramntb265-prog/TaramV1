# Copilot Instructions

Always follow these documents in order:

1. `docs/architecture.md`              → Architecture & responsibilities
2. `docs/coding-convention.md`         → Naming and coding style
3. `docs/folder-structure.md`          → Project structure
4. `prompts/generate-automation.md`    → How to generate automation code (single source of truth for generation rules)

---

## When implementing a feature / test case

- Always follow `prompts/generate-automation.md` strictly.
- Do not invent locators, selectors, URLs, or business rules.
- Do not redesign or extend the architecture.
- Prefer reuse of existing Workflows, Page Objects, and helpers.

---

## User Preference

For any request such as "implement test case", "generate automation", or similar:

→ Follow `prompts/generate-automation.md` completely  
→ Use the Three Generation States (READY / NEED IMPLEMENTATION / BLOCKED)  
→ Only stop when truly missing information (STATE 3)