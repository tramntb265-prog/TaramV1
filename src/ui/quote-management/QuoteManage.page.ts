import { Locator, Page, expect } from '@playwright/test';
import { runActionWithHealing } from '../../utils/healing/healLocator.js';
import { healableToBeVisible } from '../../utils/healing/healableExpected.js';
import { TableComponent } from '../components/table.component.js';

export class QuotesManagePage {
    readonly page: Page;
    private currentSearchQuery = '';

    // --- Header & Primary Actions ---
    readonly breadcrumbQuotes: Locator;
    readonly createQuoteButton: Locator;
    readonly mainContainer: Locator;

    // --- Search & Filters ---
    readonly searchInput: Locator;
    readonly statusButton: Locator;
    readonly viewButton: Locator;
    readonly toggleColumn: Locator;

    // --- Table & Data ---
    readonly quotesTable: Locator;
    readonly tableComponent: TableComponent;
    readonly noDataMessage: Locator;

    // --- Toggle Columns Menu & Checkboxes ---
    readonly toggleColumnMenu: Locator;
    readonly colQuoteNumber: Locator;
    readonly colCustomer: Locator;
    readonly colDateIssued: Locator;
    readonly colDateExpiry: Locator;
    readonly colStatus: Locator;
    readonly colAmount: Locator;

    // --- Row Action Menu (3 dots) ---
    readonly menuContainer: Locator;
    readonly viewOption: Locator;
    readonly editOption: Locator;
    readonly deleteOption: Locator;

    readonly createQuoteSuccess: Locator;
    readonly deleteQuoteSuccess: Locator;

    readonly deleteConfirmationBox: Locator;
    readonly btnCancel: Locator;
    readonly btnYes: Locator;
    readonly btnClose: Locator;

    constructor(page: Page) {
        this.page = page;

        this.breadcrumbQuotes = this.page.getByRole('navigation', { name: 'Breadcrumb' });
        this.mainContainer = this.page.locator('body');

        this.createQuoteButton = this.page.getByRole('button', { name: 'Create New Quote' });

        this.searchInput = this.page.getByPlaceholder('Search Quotes ...');
        this.statusButton = this.page.getByRole('button', { name: 'Status' });
        this.viewButton = this.page.getByRole('button', { name: 'View' }).first();
        this.toggleColumn = this.page.locator('[role="menu"]').filter({ hasText: /toggle columns/i }).first();

        this.quotesTable = this.page.getByRole('table');
        this.tableComponent = new TableComponent(this.quotesTable);
        this.noDataMessage = this.page.locator('.no-data-element-class');

        // Locator cho menu Toggle Columns và các mục con bên trong
        this.toggleColumnMenu = this.page.locator('[role="menu"]').filter({ hasText: /toggle columns/i }).first();
        this.colQuoteNumber = this.toggleColumnMenu.getByRole('menuitemcheckbox', { name: 'quoteNumber' });
        this.colCustomer = this.toggleColumnMenu.getByRole('menuitemcheckbox', { name: 'customer' });
        this.colDateIssued = this.toggleColumnMenu.getByRole('menuitemcheckbox', { name: 'dateIssued' });
        this.colDateExpiry = this.toggleColumnMenu.getByRole('menuitemcheckbox', { name: 'dateExpiry' });
        this.colStatus = this.toggleColumnMenu.getByRole('menuitemcheckbox', { name: 'status' });
        this.colAmount = this.toggleColumnMenu.getByRole('menuitemcheckbox', { name: 'amount' });
        
        this.menuContainer = this.page.locator('[role="menu"]').first();
        this.viewOption = this.menuContainer.getByText('View', { exact: true });
        this.editOption = this.menuContainer.getByText('Edit', { exact: true });
        this.deleteOption = this.menuContainer.getByText('Delete', { exact: true });

        this.createQuoteSuccess = this.page.getByText(/create quote successfully!?|quote created successfully!?/i);
        this.deleteQuoteSuccess = this.page.getByText(/deleted quote successfully!?|delete quote successfully!?|quote deleted successfully!?/i);

        this.deleteConfirmationBox = this.page.getByRole('dialog', { name: 'Confirmation' });
        this.btnCancel = this.deleteConfirmationBox.getByRole('button', { name: 'Cancel' });
        this.btnYes = this.deleteConfirmationBox.getByRole('button', { name: 'Yes' });
        this.btnClose = this.deleteConfirmationBox.getByRole('button', { name: 'Close' });
    }

    async expectLoaded(): Promise<void> {
        await expect(this.searchInput).toBeVisible({ timeout: 15000 });
        await expect(this.quotesTable).toBeVisible({ timeout: 15000 });
        await this.tableComponent.expectLoaded();
    }

    async expectPageReady(): Promise<void> {
        await expect(this.searchInput).toBeVisible({ timeout: 15000 });
        await expect(this.createQuoteButton).toBeVisible({ timeout: 15000 });
        await healableToBeVisible(this.page, this.mainContainer);
    }

    async expectQuotesTableVisible(): Promise<void> {
        await expect(this.quotesTable).toBeVisible({ timeout: 15000 });
    }

    async dismissTransientOverlays(): Promise<void> {
        if (await this.deleteConfirmationBox.isVisible().catch(() => false)) {
            if (await this.btnClose.isVisible().catch(() => false)) {
                await this.btnClose.click({ timeout: 3000 }).catch(() => undefined);
            }
            await this.page.keyboard.press('Escape').catch(() => undefined);
            await expect(this.deleteConfirmationBox).toBeHidden({ timeout: 5000 }).catch(() => undefined);
        }

        if (await this.menuContainer.isVisible().catch(() => false)) {
            await this.page.keyboard.press('Escape').catch(() => undefined);
            await this.page.waitForTimeout(100);
        }
    }

    async searchQuote(keyword: string): Promise<void> {
        const responsePromise = this.waitForSearch(keyword);

        await this.searchInput.clear();
        await runActionWithHealing(this.page, this.searchInput, 'fill', async () => {
            await this.searchInput.fill(keyword);
        }, { value: keyword, test: 'quote-search' });
        this.currentSearchQuery = keyword;

        await responsePromise;
    }

    async waitForSearch(expectedQuery: string = this.currentSearchQuery, timeoutMs: number = 8000) {
        const normalizedExpected = expectedQuery.trim().toLowerCase();

        const response = await this.page
            .waitForResponse(
                res => this.isSearchResponse(res.url(), res.status(), normalizedExpected),
                { timeout: timeoutMs }
            )
            .catch(() => null);

        if (!response) {
            await this.page.waitForLoadState('networkidle', { timeout: 2000 }).catch(() => undefined);
        }

        return response;
    }

    private isSearchResponse(url: string, status: number, normalizedExpected: string): boolean {
        if (status !== 200) {
            return false;
        }

        try {
            const parsed = new URL(url);
            const path = parsed.pathname.toLowerCase();
            if (!path.includes('quote')) {
                return false;
            }

            const params = parsed.searchParams;
            const preferredKeys = ['search', 'keyword', 'keywords', 'q', 'query'];
            const matchesPreferredKey = preferredKeys.some(key => {
                if (!params.has(key)) {
                    return false;
                }

                return (params.get(key) ?? '').trim().toLowerCase() === normalizedExpected;
            });

            if (matchesPreferredKey) {
                return true;
            }

            const allValues = [...params.values()].map(value => value.trim().toLowerCase());
            return allValues.includes(normalizedExpected);
        } catch {
            return false;
        }
    }
}