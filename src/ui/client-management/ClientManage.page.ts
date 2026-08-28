import { Locator, Page, expect } from '@playwright/test';
import { runActionWithHealing } from '../../utils/healing/healLocator.js';
import { healableToBeVisible } from '../../utils/healing/healableExpected.js';
import { TableComponent } from '../components/table.component.js';

export class ClientsManagePage {
  readonly page: Page;
  private currentSearchQuery = '';

  readonly breadcrumbManage: Locator;
  readonly addClientButton: Locator;

  readonly mainContainer: Locator;

  readonly searchInput: Locator;
  readonly viewButton: Locator;
  readonly toggleColumn: Locator;

  readonly clientsTable: Locator;
  readonly noDataMessage: Locator;

  readonly tableComponent: TableComponent;

  readonly menuContainer: Locator;
  readonly viewOption: Locator;
  readonly editOption: Locator;
  readonly deleteOption: Locator;
  readonly addClientSuccess: Locator;
  readonly deleteClientSuccess: Locator;

  readonly deleteConfirmationBox: Locator;
  readonly btnCancel: Locator;
  readonly btnYes: Locator;
  readonly btnClose: Locator;

  constructor(page: Page) {
    this.page = page;
    this.breadcrumbManage = this.page.getByRole('navigation', { name: 'Breadcrumb' });
    this.addClientButton = page.getByRole('button', { name: 'Add Client' });

    this.mainContainer = this.page.locator('body');

    this.searchInput = this.page.getByPlaceholder('Search Clients ...');
    this.viewButton = this.page.getByRole('button', { name: 'View' });
    this.toggleColumn = this.page.getByRole('menu').filter({ hasText: 'Toggle columns' });

    this.clientsTable = this.page.getByRole('table');
    this.tableComponent = new TableComponent(this.clientsTable);
    this.noDataMessage = this.page.locator('.no-data-element-class');

    this.addClientSuccess = this.page.getByText('Add client successfully!');
    this.deleteClientSuccess = this.page.getByText(/deleted client successfully!?|delete client successfully!?|client deleted successfully!?/i);

    this.menuContainer = this.page.locator('[role="menu"]').first();
    this.viewOption = this.menuContainer.getByText('View', { exact: true });
    this.editOption = this.menuContainer.getByText('Edit', { exact: true });
    this.deleteOption = this.menuContainer.getByText('Delete', { exact: true });

    this.deleteConfirmationBox = page.getByRole('dialog', { name: 'Confirmation' });
    
    this.btnCancel = this.deleteConfirmationBox.getByRole('button', { name: 'Cancel' });
    this.btnYes = this.deleteConfirmationBox.getByRole('button', { name: 'Yes' });
    this.btnClose = this.deleteConfirmationBox.getByRole('button', { name: 'Close' });
  }

  async expectLoaded() {
    await expect(this.searchInput).toBeVisible({ timeout: 15000 });
    await expect(this.clientsTable).toBeVisible({ timeout: 15000 });
    await this.tableComponent.expectLoaded();
  }

  async expectPageReady() {
    await expect(this.searchInput).toBeVisible({ timeout: 15000 });
    await expect(this.addClientButton).toBeVisible({ timeout: 15000 });
  }

  async expectBreadcrumb(path: 'Clients > Manage') {
    await expect(this.breadcrumbManage).toBeVisible();
    await expect(this.breadcrumbManage).toHaveText(/Clients.*Manage/);
    await healableToBeVisible(this.page, this.mainContainer);
    expect(path).toBe('Clients > Manage');
  }

  async expectAddClientButtonVisible() {
    await expect(this.addClientButton).toBeVisible();
  }

  async expectAddClientButtonEnabled() {
    await expect(this.addClientButton).toBeEnabled();
  }

  async expectSearchInputValue(expectedValue: string) {
    await expect(this.searchInput).toHaveValue(expectedValue);
  }

  async expectSearchInputPlaceholder(placeholder: string) {
    await healableToBeVisible(this.page, this.searchInput);
    const actualPlaceholder = await this.searchInput.getAttribute('placeholder');
    expect(actualPlaceholder).toBe(placeholder);
  }

  async expectClientsTableVisible() {
    await expect(this.clientsTable).toBeVisible();
  }

  async searchClient(keyword: string) {
    const responsePromise = this.waitForSearch(keyword);

    await this.searchInput.clear();
    await runActionWithHealing(this.page, this.searchInput, 'fill', async () => {
      await this.searchInput.fill(keyword);
    }, { value: keyword, test: 'client-search' });

    this.currentSearchQuery = keyword;

    await responsePromise;
  }

  async verifySearchResults(expectedKeyword: string, expectEmpty: boolean = false) {
    await this.tableComponent.expectLoaded();
    const normalizedKeyword = this.normalizeSearchText(expectedKeyword);

    if (expectEmpty && await this.tableComponent.hasNoResults()) {
      return;
    }

    const rows = await this.getVisibleRowsSearchableFields();
    for (const [index, row] of rows.entries()) {
      const matchesKeyword = Object.values(row).some(value => this.normalizeSearchText(value).includes(normalizedKeyword));
      expect(
        matchesKeyword,
        `Row ${index + 1} does not match keyword "${expectedKeyword}". Values: ${JSON.stringify(row)}`
      ).toBe(true);
    }
  }

  async expectSingleExactNameResult(name: string) {
    await this.tableComponent.expectLoaded();
    const actualName = await this.getFirstRowName();
    expect(actualName.toLowerCase()).toBe(name.toLowerCase());
  }

  async getVisibleRowCount(): Promise<number> {
    return this.tableComponent.rows.count();
  }

  async getFirstRowName(): Promise<string> {
    return this.tableComponent.getCellText(this.tableComponent.rows.first(), 'Name');
  }

  async selectClientRecordByName(clientName: string): Promise<void> {
    await this.tableComponent.expectLoaded();
    const targetRow = this.tableComponent.rows.filter({ hasText: clientName }).first();
    await expect(targetRow, `Cannot find client row with name: ${clientName}`).toBeVisible();
    await targetRow.click();
  }

  async getVisibleRowsNameEmail(): Promise<Array<{ name: string; email: string }>> {
    const rowCount = await this.getVisibleRowCount();
    const rows: Array<{ name: string; email: string }> = [];

    for (let index = 0; index < rowCount; index++) {
      const row = this.tableComponent.rows.nth(index);
      rows.push({
        name: await this.tableComponent.getCellText(row, 'Name'),
        email: await this.tableComponent.getCellText(row, 'Email'),
      });
    }

    return rows;
  }

  async getVisibleRowsSearchableFields(): Promise<Array<{ name: string; email: string; mobile: string; ndisNumber: string }>> {
    const rowCount = await this.getVisibleRowCount();
    const rows: Array<{ name: string; email: string; mobile: string; ndisNumber: string }> = [];

    for (let index = 0; index < rowCount; index++) {
      const row = this.tableComponent.rows.nth(index);
      rows.push({
        name: await this.tableComponent.getCellText(row, 'Name'),
        email: await this.tableComponent.getCellText(row, 'Email'),
        mobile: await this.tableComponent.getCellText(row, 'Mobile'),
        ndisNumber: await this.tableComponent.getCellText(row, 'NDIS Number'),
      });
    }

    return rows;
  }

  getCurrentSearchQuery(): string {
    return this.currentSearchQuery;
  }

  getNextSearchQuery(input: string): string {
    if (input === 'Backspace') {
      return this.currentSearchQuery.slice(0, -1);
    }
    return `${this.currentSearchQuery}${input}`;
  }

  async performSearchAction(input: string) {
    await this.searchInput.focus();
    if (input === 'Backspace') {
      await this.searchInput.press('Backspace');
      this.currentSearchQuery = this.currentSearchQuery.slice(0, -1);
    } else {
      await this.searchInput.type(input, { delay: 100 });
      this.currentSearchQuery = `${this.currentSearchQuery}${input}`;
    }
  }

  async performSearchActionAndWait(input: string): Promise<string> {
    const expectedQuery = this.getNextSearchQuery(input);
    const responsePromise = this.waitForSearch(expectedQuery);
    await this.performSearchAction(input);
    await responsePromise;
    return expectedQuery;
  }

  async clearSearchQueryWithBackspace() {
    while (this.currentSearchQuery.length > 0) {
      await this.performSearchActionAndWait('Backspace');
    }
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
      await this.page.waitForLoadState('networkidle', { timeout: 2000 }).catch(() => { });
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
      if (!path.includes('client')) {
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

  private async getColumnIndexByHeader(header: string): Promise<number> {
    const headers = (await this.tableComponent.headers.allInnerTexts()).map(text => text.trim().toLowerCase());
    const index = headers.findIndex(text => text === header.trim().toLowerCase());
    expect(index, `Column header not found: ${header}`).toBeGreaterThanOrEqual(0);
    return index;
  }

  private async getCellTextByHeader(row: Locator, header: string): Promise<string> {
    const index = await this.getColumnIndexByHeader(header);
    return (await row.locator('td').nth(index).innerText()).trim();
  }

  private normalizeSearchText(value: string): string {
    return value
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  private getActionMenuByEmail(email: string): Locator {
    const targetRow = this.tableComponent.rows.filter({ hasText: email }).first();
    return targetRow.getByRole('button', { name: 'Open menu' });
  }

  private getActionMenuByName(name: string): Locator {
    const targetRow = this.tableComponent.rows.filter({ hasText: name }).first();
    return targetRow.getByRole('button', { name: 'Open menu' });
  }

  async clickActionMenu(email: string) {
    const menuButton = this.getActionMenuByEmail(email);
    await menuButton.click();
  }

  async openActionMenuForClientName(clientName: string): Promise<void> {
    const targetRow = this.tableComponent.rows.filter({ hasText: clientName }).first();
    await expect(targetRow, `Cannot find client row with name: ${clientName}`).toBeVisible();

    const menuButton = targetRow.getByRole('button', { name: 'Open menu' }).first();
    await expect(menuButton).toBeVisible({ timeout: 15000 });
    await menuButton.click();
  }

  async clickViewOption() {
    await expect(this.viewOption).toBeVisible({ timeout: 15000 });
    await this.viewOption.click();
  }

  async clickDeleteOption() {
    let lastError: unknown;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await expect(this.deleteOption).toBeVisible({ timeout: 15000 });
        await this.deleteOption.click({ trial: true, timeout: 3000 });
        await this.deleteOption.click({ timeout: 5000 });
        return;
      } catch (error) {
        lastError = error;
        if (attempt === 3) break;
        await this.page.waitForTimeout(150);
      }
    }

    throw lastError;
  }

  async expectActionMenuExpanded() {
    await expect(this.menuContainer).toBeVisible({ timeout: 15000 });
    await expect(this.viewOption).toBeVisible({ timeout: 15000 });
    await expect(this.editOption).toBeVisible({ timeout: 15000 });
    await expect(this.deleteOption).toBeVisible({ timeout: 15000 });
  }

  async expectActionMenuClosed() {
    await expect(this.menuContainer).toBeHidden({ timeout: 10000 });
  }

  async clickAddClient() {
    await this.addClientButton.isVisible();
    await runActionWithHealing(this.page, this.addClientButton, 'click', async () => {
      await this.addClientButton.click();
    }, { test: 'add-client-open' });
  }

  async expectAddClientSuccessVisible() {
    await expect(this.addClientSuccess).toBeVisible();
  }

  async expectDeleteClientSuccessVisible() {
    await expect(this.deleteClientSuccess).toBeVisible({ timeout: 15000 });
  }

  async expectDeleteConfirmationDialogVisible() {
    await expect(this.deleteConfirmationBox).toBeVisible({ timeout: 15000 });
  }

  async expectDeleteConfirmationDialogClosed() {
    await expect(this.deleteConfirmationBox).toBeHidden({ timeout: 15000 });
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

  async expectDeleteConfirmationContent() {
    await this.expectDeleteConfirmationDialogVisible();
    await expect(this.deleteConfirmationBox).toContainText('Are you sure you want to delete this client?');
    await expect(this.btnCancel).toBeVisible();
    await expect(this.btnYes).toBeVisible();
  }

  async clickDeleteConfirmationCancel() {
    await expect(this.btnCancel).toBeVisible({ timeout: 15000 });
    await this.btnCancel.click();
  }

  async clickDeleteConfirmationYes() {
    let lastError: unknown;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await expect(this.btnYes).toBeVisible({ timeout: 15000 });
        await this.btnYes.click({ trial: true, timeout: 3000 });
        await this.btnYes.click({ timeout: 5000 });
        return;
      } catch (error) {
        lastError = error;
        if (attempt === 3) break;
        await this.page.waitForTimeout(150);
      }
    }

    throw lastError;
  }

  async clickDeleteConfirmationClose() {
    await expect(this.btnClose).toBeVisible({ timeout: 15000 });
    await this.btnClose.click();
  }

  async expectAnyClientNameContains(expectedNamePart: string): Promise<void> {
    await this.tableComponent.expectLoaded();
    const normalized = expectedNamePart.trim().toLowerCase();
    const names = (await this.getVisibleRowsNameEmail()).map(row => row.name.trim().toLowerCase());
    expect(
      names.some(name => name.includes(normalized)),
      `Cannot find any visible client name containing "${expectedNamePart}". Visible names: ${JSON.stringify(names)}`,
    ).toBe(true);
  }

  async expectNoClientNameContains(expectedNamePart: string): Promise<void> {
    const normalized = expectedNamePart.trim().toLowerCase();

    await expect
      .poll(async () => {
        await this.tableComponent.expectLoaded();

        if (await this.tableComponent.hasNoResults()) {
          return true;
        }

        const names = (await this.getVisibleRowsNameEmail()).map(row => row.name.trim().toLowerCase());
        return names.every(name => !name.includes(normalized));
      }, {
        timeout: 15000,
        message: `Client name containing "${expectedNamePart}" is still visible after delete operation.`,
      })
      .toBe(true);
  }
}
