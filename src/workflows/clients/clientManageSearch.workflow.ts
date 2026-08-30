import { expect, type Page } from '@playwright/test';
import { MenuPathKey } from '../../constant/pageConst.js';
import { WorkflowContract } from '../../architecture/contracts/workflow.contract.js';
import { ClientsManagePage } from '../../ui/client-management/ClientManage.page.js';
import { LeftMenuPage } from '../../ui/common/leftMenu.page.js';

export class ClientManageSearchWorkflow implements WorkflowContract<void> {
  private readonly clientManagePage: ClientsManagePage;

  constructor(
    private readonly page: Page,
    private readonly leftMenu: LeftMenuPage,
  ) {
    this.clientManagePage = new ClientsManagePage(page);
  }

  async execute(): Promise<void> {
    await this.executeOpenPage();
  }

  async executeOpenPage(): Promise<void> {
    await this.openClientManagementPage();
  }

  async executeExactMatchSearch(keyword: string, expectedName: string): Promise<void> {
    await this.openClientManagementPage();
    await this.clientManagePage.searchClient(keyword);
    await this.clientManagePage.expectSingleExactNameResult(expectedName);
  }

  async executeSearchAcrossFields(keyword: string): Promise<void> {
    await this.openClientManagementPage();
    await this.clientManagePage.searchClient(keyword);
    await this.clientManagePage.verifySearchResults(keyword);
  }

  async executeSearchWithNoResults(keyword: string): Promise<void> {
    await this.openClientManagementPage();
    await this.clientManagePage.searchClient(keyword);
    await this.clientManagePage.verifySearchResults(keyword, true);
    await expect(this.clientManagePage.searchInput).toHaveValue(keyword);
  }

  async executeClearSearch(keyword: string): Promise<void> {
    await this.openClientManagementPage();
    await this.clientManagePage.searchClient(keyword);
    await this.clientManagePage.clearSearchQueryWithBackspace();
    await this.clientManagePage.expectSearchInputValue('');
    const paginationState = await this.clientManagePage.tableComponent.getPaginationState();
    expect(paginationState.currentPage).toBe(1);
  }

  private async openClientManagementPage(): Promise<void> {
    await this.leftMenu.navigateTo('CLIENTS_MANAGE' as MenuPathKey);
    await this.clientManagePage.expectLoaded();
    await this.clientManagePage.expectBreadcrumb('Clients > Manage');
    await this.clientManagePage.expectAddClientButtonVisible();
    await this.clientManagePage.expectAddClientButtonEnabled();
  }
}