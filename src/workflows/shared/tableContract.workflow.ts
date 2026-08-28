import { expect } from '@playwright/test';
import type { Locator } from '@playwright/test';
import type {
  TableContractAdapter,
  TableContractCapabilities,
  TableContractDataset,
} from '../../architecture/contracts/tableContract.adapter.js';

const DEFAULT_CAPABILITIES: TableContractCapabilities = {
  supportsPagination: true,
  supportsColumnToggle: false,
};

const DEFAULT_DATASET: TableContractDataset = {
  rowsPerPageSmall: '20',
  rowsPerPageLarge: '50',
};

export class TableContractWorkflow {
  private readonly capabilities: TableContractCapabilities;
  private readonly dataset: TableContractDataset;

  constructor(private readonly adapter: TableContractAdapter) {
    this.capabilities = {
      ...DEFAULT_CAPABILITIES,
      ...adapter.capabilities,
    };

    this.dataset = {
      ...DEFAULT_DATASET,
      ...adapter.dataset,
    };
  }

  supportsPagination(): boolean {
    return this.capabilities.supportsPagination;
  }

  supportsColumnToggle(): boolean {
    return this.capabilities.supportsColumnToggle;
  }

  async executeTableContract001RenderTableStructure(): Promise<void> {
    await this.openAndLoad();
    await expect(this.adapter.table.headers.first()).toBeVisible();
    await expect(this.adapter.table.rows.first()).toBeVisible();
  }

  async executeTableContract002RenderRecordsWithinConfiguredPageSize(): Promise<void> {
    await this.openAndLoad();

    const rowCount = await this.adapter.table.rows.count();
    expect(rowCount).toBeGreaterThan(0);

    const pageSize = await this.getSelectedRowsPerPageValue();
    if (pageSize !== null) {
      expect(rowCount).toBeLessThanOrEqual(pageSize);
    }
  }

  async executeTableContract003DisplayPaginationControls(): Promise<void> {
    await this.openAndLoad();
    await this.adapter.table.expectPaginationControlBarVisible();
  }

  async executeTableContract004ChangeRowsPerPageValue(): Promise<void> {
    await this.openAndLoad();
    await this.adapter.table.expectPaginationControlBarVisible();

    await this.adapter.table.changeRowsPerPage(this.dataset.rowsPerPageSmall);
    await this.adapter.table.expectLoaded();

    const rowCount = await this.adapter.table.rows.count();
    expect(rowCount).toBeLessThanOrEqual(Number(this.dataset.rowsPerPageSmall));
  }

  async executeTableContract005NavigateToNextPage(): Promise<void> {
    await this.openAndLoad();

    const previousState = await this.adapter.table.getPaginationState();
    expect(previousState.currentPage).toBeLessThan(previousState.totalPages);

    await this.adapter.table.goToNextPage();

    await expect.poll(async () => {
      const state = await this.adapter.table.getPaginationState();
      return state.currentPage;
    }).toBe(previousState.currentPage + 1);
  }

  async executeTableContract006NavigateToPreviousPage(): Promise<void> {
    await this.openAndLoad();

    await this.adapter.table.goToLastPage();
    const previousState = await this.adapter.table.getPaginationState();
    expect(previousState.currentPage).toBeGreaterThan(1);

    await this.adapter.table.goToPreviousPage();

    await expect.poll(async () => {
      const state = await this.adapter.table.getPaginationState();
      return state.currentPage;
    }).toBe(previousState.currentPage - 1);
  }

  async executeTableContract007NavigateDirectlyToFirstPage(): Promise<void> {
    await this.openAndLoad();

    await this.adapter.table.goToLastPage();
    const before = await this.adapter.table.getPaginationState();
    expect(before.currentPage).toBeGreaterThan(1);

    await this.adapter.table.goToFirstPage();

    await expect.poll(async () => {
      const state = await this.adapter.table.getPaginationState();
      return state.currentPage;
    }).toBe(1);

    await this.adapter.table.verifyPaginationButtonsState('first-page');
  }

  async executeTableContract008NavigateDirectlyToLastPage(): Promise<void> {
    await this.openAndLoad();

    const before = await this.adapter.table.getPaginationState();
    expect(before.totalPages).toBeGreaterThan(1);

    await this.adapter.table.goToLastPage();

    await expect.poll(async () => {
      const state = await this.adapter.table.getPaginationState();
      return state.currentPage;
    }).toBe(before.totalPages);

    await this.adapter.table.verifyPaginationButtonsState('last-page');
  }

  async executeTableContract009ResetPositionAfterRowsPerPageChange(): Promise<void> {
    await this.openAndLoad();

    await this.adapter.table.goToLastPage();
    const movedState = await this.adapter.table.getPaginationState();
    expect(movedState.currentPage).toBeGreaterThan(1);

    await this.adapter.table.changeRowsPerPage(this.dataset.rowsPerPageLarge);

    await expect.poll(async () => {
      const state = await this.adapter.table.getPaginationState();
      return state.currentPage;
    }).toBe(1);
  }

  async executeTableContract010KeepRowSetConsistentAfterForwardAndBackwardNavigation(): Promise<void> {
    await this.openAndLoad();

    await this.adapter.table.goToFirstPage();
    const initialRows = await this.captureVisibleRowIdentities();

    const state = await this.adapter.table.getPaginationState();
    expect(state.totalPages).toBeGreaterThan(1);

    await this.adapter.table.goToNextPage();
    await this.adapter.table.goToPreviousPage();

    await expect.poll(async () => {
      const currentState = await this.adapter.table.getPaginationState();
      return currentState.currentPage;
    }).toBe(1);

    const finalRows = await this.captureVisibleRowIdentities();
    expect(finalRows).toEqual(initialRows);
  }

  async executeTableContract011ShowEmptyStateWhenDatasetHasNoRecords(): Promise<void> {
    await this.openAndLoad();
    if (this.adapter.prepareEmptyState) {
      await this.adapter.prepareEmptyState();
    }

    const hasNoResults = await this.adapter.table.hasNoResults();
    expect(hasNoResults).toBe(true);
  }

  async executeTableContract012OpenToggleColumnsMenu(): Promise<void> {
    await this.openAndLoad();
    await this.openToggleMenu();
    await this.adapter.table.expectToggleMenuVisible();

    const toggleCount = await this.adapter.table.getToggleOptionCount();
    expect(toggleCount).toBeGreaterThan(0);
  }

  async executeTableContract013VerifyConfigurableColumnsAreListedOnce(): Promise<void> {
    await this.openAndLoad();
    await this.openToggleMenu();

    const toggleLabels = await this.adapter.table.getToggleOptionLabels();
    const uniqueLabels = new Set(toggleLabels.map((label) => label.toLowerCase()));
    expect(uniqueLabels.size).toBe(toggleLabels.length);

    const headers = await this.adapter.table.getVisibleHeaderTexts();
    for (const label of toggleLabels) {
      expect(headers.some((header) => header.toLowerCase() === label.toLowerCase())).toBe(true);
    }
  }

  async executeTableContract014ToggleOneConfiguredColumnOffAndOn(): Promise<void> {
    await this.openAndLoad();

    const toggleLabel = this.dataset.toggleColumnLabel;
    expect(toggleLabel, 'toggleColumnLabel is required for column toggle scenario').toBeTruthy();
    if (!toggleLabel) {
      return;
    }

    await this.openToggleMenu();
    await this.adapter.table.expectToggleOptionVisible(toggleLabel);

    await this.adapter.table.getToggleOption(toggleLabel).click();
    await this.adapter.table.expectColumnVisibility(toggleLabel, false);

    await this.openToggleMenu();
    await this.adapter.table.getToggleOption(toggleLabel).click();
    await this.adapter.table.expectColumnVisibility(toggleLabel, true);
  }

  async executeTableContract015HideMultipleOptionalColumns(): Promise<void> {
    await this.openAndLoad();
    await this.openToggleMenu();

    const labels = await this.getCheckedOptionLabels(2);
    for (const label of labels) {
      await this.adapter.table.getToggleOption(label).click();
      await this.adapter.table.expectColumnVisibility(label, false);
      await this.openToggleMenu();
    }

    await this.adapter.table.expectNoHeaderOverlap();
  }

  async executeTableContract016RestoreHiddenColumnsIndividually(): Promise<void> {
    await this.openAndLoad();
    await this.openToggleMenu();

    const labels = await this.getCheckedOptionLabels(2);
    for (const label of labels) {
      await this.adapter.table.getToggleOption(label).click();
      await this.openToggleMenu();
    }

    for (const label of labels) {
      await this.adapter.table.getToggleOption(label).click();
      await this.adapter.table.expectColumnVisibility(label, true);
      await this.openToggleMenu();
    }
  }

  async executeTableContract017VerifyToggleStateReflectsTableState(): Promise<void> {
    await this.openAndLoad();
    await this.openToggleMenu();

    const label = await this.getSingleCheckedOptionLabel();

    await this.adapter.table.getToggleOption(label).click();
    await this.openToggleMenu();

    expect(await this.adapter.table.isToggleOptionChecked(label)).toBe(false);

    const visibleLabels = await this.adapter.table.getVisibleHeaderTexts();
    for (const visibleLabel of visibleLabels) {
      if (visibleLabel.toLowerCase() === label.toLowerCase()) {
        expect(await this.adapter.table.isToggleOptionChecked(visibleLabel)).toBe(true);
      }
    }
  }

  async executeTableContract018VerifyColumnVisibilityPersistsAfterMenuCloses(): Promise<void> {
    await this.openAndLoad();
    await this.openToggleMenu();

    const label = await this.getSingleCheckedOptionLabel();

    await this.adapter.table.getToggleOption(label).click();
    await this.adapter.table.clickOutsideToggleMenu();

    await this.adapter.table.expectColumnVisibility(label, false);
    await this.adapter.table.expectToggleMenuClosed();
  }

  async executeTableContract019VerifyColumnVisibilityAfterRefresh(): Promise<void> {
    await this.openAndLoad();
    await this.openToggleMenu();

    const label = await this.getSingleCheckedOptionLabel();

    await this.adapter.table.getToggleOption(label).click();
    await this.adapter.table.clickOutsideToggleMenu();
    await this.adapter.table.expectColumnVisibility(label, false);

    if (!this.adapter.refreshPage) {
      return;
    }

    await this.adapter.refreshPage();
    await this.openAndLoad();
    await this.adapter.table.expectColumnVisibility(label, false);
  }

  async executeTableContract020VerifyTableRemainsFunctionalAfterHidingColumns(): Promise<void> {
    await this.openAndLoad();
    await this.openToggleMenu();

    const labels = await this.getCheckedOptionLabels(2);
    for (const label of labels) {
      await this.adapter.table.getToggleOption(label).click();
      await this.adapter.table.expectColumnVisibility(label, false);
      await this.openToggleMenu();
    }

    if (this.adapter.capabilities?.supportsPagination) {
      const before = await this.adapter.table.getPaginationState();
      if (before.totalPages > 1) {
        await this.adapter.table.goToNextPage();
        await this.adapter.table.goToPreviousPage();
      }
    }

    await this.adapter.table.expectNoHeaderOverlap();
  }

  private async openAndLoad(): Promise<void> {
    await this.adapter.open();
    await this.adapter.table.expectLoaded();
    if (this.adapter.resetState) {
      await this.adapter.resetState();
    }
  }

  private async openToggleMenu(): Promise<void> {
    if (!this.adapter.openToggleMenu) {
      throw new Error('openToggleMenu() is required for table toggle scenarios.');
    }

    await this.adapter.openToggleMenu();
  }

  private async getToggleableOptions(): Promise<Locator[]> {
    const count = await this.adapter.table.getToggleOptionCount();
    const items: Locator[] = [];

    for (let index = 0; index < count; index++) {
      items.push(this.adapter.table.getToggleOptions().nth(index));
    }

    return items;
  }

  private async getSingleCheckedOptionLabel(): Promise<string> {
    const labels = await this.getCheckedOptionLabels(1);
    return labels[0]!;
  }

  private async getCheckedOptionLabels(minimumCount: number): Promise<string[]> {
    const options = await this.getToggleableOptions();
    const labels: string[] = [];

    for (const option of options) {
      if (await option.isChecked()) {
        labels.push((await option.innerText()).trim());
      }
    }

    expect(labels.length).toBeGreaterThanOrEqual(minimumCount);
    return labels.slice(0, minimumCount);
  }

  private async captureVisibleRowIdentities(): Promise<string[]> {
    const count = await this.adapter.table.rows.count();
    const identities: string[] = [];

    for (let index = 0; index < count; index++) {
      const row = this.adapter.table.rows.nth(index);
      identities.push(await this.getRowIdentity(row));
    }

    return identities;
  }

  private async getRowIdentity(row: Locator): Promise<string> {
    if (this.adapter.getRowIdentity) {
      return this.adapter.getRowIdentity(row);
    }

    return (await row.innerText())
      .replace(/\s+/g, ' ')
      .trim();
  }

  private async getSelectedRowsPerPageValue(): Promise<number | null> {
    const inputValue = await this.adapter.table.rowsPerPageDropdown
      .inputValue()
      .catch(() => '');

    const parsedInput = Number(inputValue);
    if (Number.isFinite(parsedInput) && parsedInput > 0) {
      return parsedInput;
    }

    const textValue = (await this.adapter.table.rowsPerPageDropdown.textContent())?.trim() ?? '';
    const parsedText = Number(textValue);
    if (Number.isFinite(parsedText) && parsedText > 0) {
      return parsedText;
    }

    return null;
  }
}
