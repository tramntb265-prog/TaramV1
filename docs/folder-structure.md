automation-framework/
│
├── docs/
│   ├── architecture.md
│   ├── folder-structure.md
│   ├── coding-convention.md
│   ├── testcase-template.md
│   └── workflow-catalog.md
│
├── prompts/
│   └── generate-automation.md
│
├── src/
│   │
│   ├── tests/
│   │   ├── client/
│   │   │   ├── add-client.spec.ts
│   │   │   ├── edit-client.spec.ts
│   │   │   └── delete-client.spec.ts
│   │   │
│   │   ├── booking/
│   │   └── invoice/
│   │
│   ├── workflows/
│   │   ├── client/
│   │   │   ├── AddClientWorkflow.ts
│   │   │   ├── EditClientWorkflow.ts
│   │   │   └── DeleteClientWorkflow.ts
│   │   │
│   │   ├── booking/
│   │   └── invoice/
│   │
│   ├── ui/
│   │   ├── client/
│   │   │   ├── AddClientDialog.ts
│   │   │   ├── EditClientDialog.ts
│   │   │   └── ClientListPage.ts
│   │   │
│   │   ├── booking/
│   │   ├── common/
│   │   └── components/
│   │
│   ├── fixtures/
│   │   ├── test-data/
│   │   ├── users/
│   │   └── environments/
│   │
│   ├── utils/
│   │   ├── helpers.ts
│   │   ├── faker.ts
│   │   ├── api.ts
│   │   └── constants.ts
│   │
│   └── types/
│       ├── client.ts
│       └── booking.ts
│
├── playwright.config.ts
├── package.json
├── tsconfig.json
└── README.md


Business Test Case
│
▼
add-client.spec.ts
│
▼
AddClientWorkflow.ts
│
▼
AddClientDialog.ts
│
▼
Playwright API