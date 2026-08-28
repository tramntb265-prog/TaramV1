import { Locator, Page, expect } from '@playwright/test';
import { RowsPerPage } from '../../constant/pageConst.js';

export class TableComponent {
  private readonly page: Page;
  readonly headers: Locator;
  readonly rows: Locator;
  readonly paginationContainer: Locator;
  readonly rowsPerPageDropdown: Locator;
  readonly paginationInfo: Locator;
  readonly firstPageButton: Locator;
  readonly previousPageButton: Locator;
  readonly nextPageButton: Locator;
  readonly lastPageButton: Locator;
  readonly toggleColumn: Locator;

  get pageHandle(): Page {
    return this.page;
  }

  get rowCount(): Promise<number> {
    return this.rows.count();
  }

  constructor(private table: Locator) {
    this.page = table.page();
    this.headers = table.locator('thead th');

    this.rows = table.locator('tbody tr');

    this.paginationContainer = this.page.locator('div').filter({ hasText: 'Rows per page' }).last();
    this.rowsPerPageDropdown = this.paginationContainer.getByRole('combobox');
    this.paginationInfo = this.page.locator('text=/Page \\d+ of \\d+/');
    this.firstPageButton = this.page.getByRole('button', { name: 'Go to first page' });
    this.previousPageButton = this.page.getByRole('button', { name: 'Go to previous page' });
    this.nextPageButton = this.page.getByRole('button', { name: 'Go to next page' });
    this.lastPageButton = this.page.getByRole('button', { name: 'Go to last page' });
    this.toggleColumn = this.page.getByRole('menu').filter({ hasText: 'Toggle columns' });
  }
  async expectLoaded() {
    await expect(this.headers.first()).toBeVisible({ timeout: 15000 });
    await expect(this.rows.first()).toBeVisible({ timeout: 15000 });
  }

  getToggleOptions(): Locator {
    return this.toggleColumn.getByRole('menuitemcheckbox');
  }

  async getToggleOptionCount(): Promise<number> {
    return this.getToggleOptions().count();
  }

  async getToggleOptionLabels(): Promise<string[]> {
    const count = await this.getToggleOptionCount();
    const labels: string[] = [];

    for (let index = 0; index < count; index++) {
      labels.push((await this.getToggleOptions().nth(index).innerText()).trim());
    }

    return labels.filter(Boolean);
  }

  async isToggleOptionChecked(toggleLabel: string): Promise<boolean> {
    return this.getToggleOption(toggleLabel).isChecked();
  }

  async isToggleOptionDisabled(toggleLabel: string): Promise<boolean> {
    return this.getToggleOption(toggleLabel).isDisabled();
  }

  async getVisibleHeaderTexts(): Promise<string[]> {
    return (await this.headers.allInnerTexts()).map(text => text.trim()).filter(Boolean);
  }

  async captureHeaderOrder(): Promise<string[]> {
    return this.getVisibleHeaderTexts();
  }

  async clickOutsideToggleMenu(): Promise<void> {
    await this.page.mouse.click(8, 8);
  }

  async scrollToggleMenuToBottom(): Promise<void> {
    await this.toggleColumn.evaluate(node => {
      node.scrollTop = node.scrollHeight;
    });
  }

  async scrollToggleMenuToTop(): Promise<void> {
    await this.toggleColumn.evaluate(node => {
      node.scrollTop = 0;
    });
  }

  async canScrollToggleMenu(): Promise<boolean> {
    return this.toggleColumn.evaluate(node => node.scrollHeight > node.clientHeight + 1);
  }

  async expectToggleMenuHidden() {
    await expect(this.toggleColumn).toBeHidden();
  }

  async expectToggleMenuClosed() {
    await this.expectToggleMenuHidden();
  }

  async expectHeaderOrder(expectedHeaders: string[]): Promise<void> {
    expect(await this.captureHeaderOrder()).toEqual(expectedHeaders);
  }

  async expectNoHeaderOverlap(): Promise<void> {
    const headerCount = await this.headers.count();
    const boxes: Array<{ left: number; right: number }> = [];

    for (let index = 0; index < headerCount; index++) {
      const header = this.headers.nth(index);
      if (!(await header.isVisible().catch(() => false))) {
        continue;
      }

      const box = await header.boundingBox();
      if (!box) {
        continue;
      }

      boxes.push({ left: box.x, right: box.x + box.width });
    }

    for (let index = 1; index < boxes.length; index++) {
      expect(boxes[index]!.left).toBeGreaterThanOrEqual(boxes[index - 1]!.right - 1);
    }
  }

  async hasNoResults(): Promise<boolean> {
    if ((await this.rows.count()) !== 1) return false;

    const text = await this.rows.first().innerText();
    return text.includes('No results.');
  }

  async isColumnVisible(column: string): Promise<boolean> {
    return this.headers.filter({ hasText: column }).isVisible();
  }

  async expectColumnVisibility(column: string, isVisible: boolean) {
    console.log(await this.headers.allTextContents());
    let col = this.headers.filter({ hasText: column });
    if (isVisible) {
      await expect(col).toBeVisible();
    } else {
      await expect(col).toBeHidden();
    }
  }

  private async getColumnIndexByHeader(header: string): Promise<number> {
    const headers = (await this.headers.allInnerTexts()).map(text => text.trim().toLowerCase());
    const index = headers.findIndex(text => text === header.trim().toLowerCase());
    expect(index, `Column header not found: ${header}`).toBeGreaterThanOrEqual(0);
    return index;
  }

  async getCellText(
    row: Locator,
    columnName: string
  ): Promise<string> {
    const columnIndex = await this.getColumnIndexByHeader(
      columnName
    );

    return (
      await row
        .locator('td')
        .nth(columnIndex)
        .innerText()
    ).trim();
  }

  async isColumnContainsText(
    columnName: string,
    expectedText: string
  ): Promise<boolean> {
    const normalizedExpected = expectedText.trim().toLowerCase();
    const rowCount = await this.rows.count();
    for (let i = 0; i < rowCount; i++) {
      const row = this.rows.nth(i);

      const cellText = (
        await this.getCellText(row, columnName)
      ).trim().toLowerCase();

      if (!cellText.includes(normalizedExpected)) {
        return false;
      }
    }

    return true;
  }

  async changeRowsPerPage(noOfRow: RowsPerPage) {
    await this.rowsPerPageDropdown.click();
    const option = this.page.getByRole('option', { name: noOfRow, exact: true }).first();
    await option.waitFor({ state: 'visible', timeout: 35000 });
    await option.click({ force: true, timeout: 35000 }).catch(async () => {
      await this.page.evaluate((value) => {
        const options = Array.from(document.querySelectorAll('[role="option"]')) as HTMLElement[];
        const target = options.find((el) => el.innerText.trim() === value && el.offsetParent !== null)
          ?? options.find((el) => el.innerText.trim() === value)
          ?? null;
        target?.click();
      }, noOfRow);
    });
  }

  async expectPaginationControlBarVisible() {
    await expect(this.paginationInfo).toBeVisible();
    await expect(this.firstPageButton).toBeVisible();
    await expect(this.previousPageButton).toBeVisible();
    await expect(this.nextPageButton).toBeVisible();
    await expect(this.lastPageButton).toBeVisible();
  }

  async getPaginationInfoText(): Promise<string> {
    return (await this.paginationInfo.first().textContent())?.trim() ?? '';
  }

  async getPaginationState(): Promise<{ currentPage: number; totalPages: number }> {
    const info = await this.getPaginationInfoText();
    const match = info.match(/^Page (\d+) of (\d+)$/);

    if (!match) {
      throw new Error(`Unable to parse pagination info: "${info}"`);
    }

    return {
      currentPage: Number(match[1]),
      totalPages: Number(match[2]),
    };
  }

  async expectNextPageLoaded(previousInfo: string) {
    await expect.poll(() => this.getPaginationInfoText()).not.toBe(previousInfo);
  }

  async goToNextPage() {
    if (!(await this.nextPageButton.isEnabled())) {
      return;
    }
    await this.nextPageButton.click().catch(() => null);
  }

  async goToPreviousPage() {
    if (!(await this.previousPageButton.isEnabled())) {
      return;
    }
    await this.previousPageButton.click().catch(() => null);
  }

  async goToFirstPage() {
    if (!(await this.firstPageButton.isEnabled())) {
      return;
    }
    await this.firstPageButton.click().catch(() => null);
  }

  async goToLastPage() {
    if (!(await this.lastPageButton.isEnabled())) {
      return;
    }
    await this.lastPageButton.click().catch(() => null);
  }

  async verifyPaginationButtonsState(position: 'first-page' | 'last-page' | 'middle') {
    if (position === 'first-page') {
      expect(await this.firstPageButton.isDisabled()).toBe(true);
      expect(await this.previousPageButton.isDisabled()).toBe(true);
    } else if (position === 'last-page') {
      expect(await this.nextPageButton.isDisabled()).toBe(true);
      expect(await this.lastPageButton.isDisabled()).toBe(true);
    } else {
      expect(await this.nextPageButton.isDisabled()).toBe(false);
      expect(await this.previousPageButton.isDisabled()).toBe(false);
    }
  }

  async expectPreviousPageLoaded(previousInfo: string) {
    await expect.poll(() => this.getPaginationInfoText()).toBe(previousInfo);
  }

  getToggleOption(toggleLabel: string): Locator {
    return this.toggleColumn.getByRole('menuitemcheckbox', { name: new RegExp(toggleLabel, 'i') });
  }

  async expectToggleMenuVisible() {
    await expect(this.toggleColumn).toBeVisible({ timeout: 15000 });
  }

  async expectToggleOptionVisible(toggleLabel: string) {
    await expect(this.getToggleOption(toggleLabel)).toBeVisible();
  }

  async toggleColumnByName<T extends Record<string, { header: string; toggleLabel: string }>>(
    config: T,
    key: keyof T
  ) {
    const { toggleLabel } = config[key];
    await this.getToggleOption(toggleLabel).click();
  }
}