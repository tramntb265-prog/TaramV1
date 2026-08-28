//Left menu navigator
export const MenuPaths = {
  // Clients
  CLIENTS_MANAGE: ['Clients', 'Manage'],

  // Quotes & Invoices
  QUOTES_NEW: ['Quotes & Invoices', 'Quotes', 'New Quote'],
  QUOTES_MANAGE: ['Quotes & Invoices', 'Quotes', 'Manage'],
  INVOICES_NEW: ['Quotes & Invoices', 'Invoices', 'New Invoice'],
  INVOICES_MANAGE: ['Quotes & Invoices', 'Invoices', 'Manage'],

  // Expenses
  EXPENSES_CREATE: ['Expenses', 'Create'],
  EXPENSES_MANAGE_PENDING: ['Expenses', 'Manage', 'Pending'],
  EXPENSES_MANAGE_FINALISED: ['Expenses', 'Manage', 'Finalised'],
  EXPENSES_REPORT: ['Expenses', 'Report'],
  EXPENSES_SUPPLIERS: ['Expenses', 'Suppliers'],
  EXPENSES_CODES: ['Expenses', 'Expense Codes'],
  EXPENSES_DEPARTMENTS: ['Expenses', 'Departments'],
  EXPENSES_COST_CENTRES: ['Expenses', 'Cost Centres'],
  EXPENSES_PROJECTS: ['Expenses', 'Projects'],

  // Schedule
  SCHEDULE_VIEW: ['Schedule', 'Schedule'],
  SCHEDULE_CALENDAR: ['Schedule', 'Calendar view'],

  // NDIS
  NDIS_CLAIMS_MANAGE: ['NDIS Claims', 'Manage'],
  NDIS_SERVICES_MANAGE: ['NDIS Services', 'Manage'],

  // Inventory
  INVENTORY_MANAGE: ['Inventory', 'Manage'],

  // Staff
  STAFF_MANAGE: ['Staff', 'Manage'],
  STAFF_PERMISSIONS: ['Staff', 'Role Permissions'],

  // Settings
  SETTINGS_ACCOUNT: ['Settings', 'Account'],
  SETTINGS_BUSINESS_DETAILS: ['Settings', 'Business', 'Business Details'],
  SETTINGS_BUSINESS_QUOTES: ['Settings', 'Business', 'Quotes & Invoices'],
  SETTINGS_BUSINESS_INTEGRATIONS: ['Settings', 'Business', 'Integrations'],
  SETTINGS_BUSINESS_BILLINGS: ['Settings', 'Business', 'Billings'],
  SETTINGS_NOTIFICATIONS: ['Settings', 'Notifications'],
} as const;

export type MenuPathKey = keyof typeof MenuPaths;


//Column header values and toggle value
export const CLIENT_COLUMN_CONFIG = {
  FULL_NAME: { header: 'Name', toggleLabel: 'Full Name' },
  EMAIL: { header: 'Email', toggleLabel: 'Email' },
  LANGUAGE: { header: 'Primary Language', toggleLabel: 'Language' },
  NDIS_NUMBER: { header: 'NDIS Number', toggleLabel: 'Ndis Number' },
  MOBILE: { header: 'Mobile', toggleLabel: 'Mobile' },
} as const;
export type ClientColumnKey = keyof typeof CLIENT_COLUMN_CONFIG;
export type ColumnHeader = typeof CLIENT_COLUMN_CONFIG[ClientColumnKey]['header'];
export type ToggleLabel = typeof CLIENT_COLUMN_CONFIG[ClientColumnKey]['toggleLabel'];


//Row per page for tables
export const ROWS_PER_PAGE_OPTIONS = ['5', '10', '20', '30', '40', '50'] as const;
export type RowsPerPage = typeof ROWS_PER_PAGE_OPTIONS[number];