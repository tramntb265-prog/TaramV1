import type { Page } from '@playwright/test';
import { MenuPathKey } from '../../constant/pageConst.js';
import { ClientsManagePage } from '../../ui/client-management/ClientManage.page.js';
import { ClientProfilePage } from '../../ui/client-management/ClientProfile.page.js';
import { LeftMenuPage } from '../../ui/common/leftMenu.page.js';
import { WorkflowContract } from '../../architecture/contracts/workflow.contract.js';

export class ClientManageWorkflow implements WorkflowContract<void> {
  private readonly clientManagePage: ClientsManagePage;
  private readonly clientProfilePage: ClientProfilePage;

  constructor(
    private readonly page: Page,
    private readonly leftMenu: LeftMenuPage,
  ) {
    this.clientManagePage = new ClientsManagePage(page);
    this.clientProfilePage = new ClientProfilePage(page);
  }

  async execute(): Promise<void> {
    await this.openClientManagementPage();
  }

  async executeOpenClientDetailByName(clientName: string): Promise<void> {
    await this.openClientManagementPage();
    await this.clientManagePage.selectClientRecordByName(clientName);
    await this.clientProfilePage.expectLoaded();
    await this.clientProfilePage.expectClientNameInHeader(clientName);
  }

  async executeSearchAndOpenClientDetail(keyword: string, clientName: string): Promise<void> {
    await this.openClientManagementPage();
    await this.clientManagePage.searchClient(keyword);
    await this.clientManagePage.expectSingleExactNameResult(clientName);
    await this.clientManagePage.selectClientRecordByName(clientName);
    await this.clientProfilePage.expectLoaded();
    await this.clientProfilePage.expectClientNameInHeader(clientName);
  }

  async executeOpenActionMenuForClient(clientName: string): Promise<void> {
    await this.openClientManagementPage();
    await this.clientManagePage.openActionMenuForClientName(clientName);
    await this.clientManagePage.expectActionMenuExpanded();
  }

  async executeOpenClientDetailFromActionMenu(clientName: string): Promise<void> {
    await this.openClientManagementPage();
    await this.clientManagePage.openActionMenuForClientName(clientName);
    await this.clientManagePage.clickViewOption();
    await this.clientProfilePage.expectLoaded();
    await this.clientProfilePage.expectClientNameInHeader(clientName);
  }

  private async openClientManagementPage(): Promise<void> {
    await this.leftMenu.navigateTo('CLIENTS_MANAGE' as MenuPathKey);
    await this.clientManagePage.expectLoaded();
    await this.clientManagePage.expectBreadcrumb('Clients > Manage');
    await this.clientManagePage.expectAddClientButtonVisible();
    await this.clientManagePage.expectAddClientButtonEnabled();
  }
}