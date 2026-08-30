import type { Page } from '@playwright/test';
import { MenuPathKey } from '../../constant/pageConst.js';
import { WorkflowContract } from '../../architecture/contracts/workflow.contract.js';
import { LeftMenuPage } from '../../ui/common/leftMenu.page.js';
import { ClientsManagePage } from '../../ui/client-management/ClientManage.page.js';
import { AddClientWorkflow } from './addClient.workflow.js';

type ManagedClient = {
  firstName: string;
  fullName: string;
};

export class ClientManageDeleteWorkflow implements WorkflowContract<void> {
  private readonly clientManagePage: ClientsManagePage;
  private readonly addClientWorkflow: AddClientWorkflow;

  constructor(
    private readonly page: Page,
    private readonly leftMenu: LeftMenuPage,
  ) {
    this.clientManagePage = new ClientsManagePage(page);
    this.addClientWorkflow = new AddClientWorkflow(page, leftMenu);
  }

  async execute(): Promise<void> {
    await this.openClientManagementPage();
  }

  async executeDeleteClient001OpenDeleteConfirmationDialog(): Promise<void> {
    const client = await this.createClientForDeletion();
    await this.searchAndOpenDeleteDialog(client.firstName);

    await this.clientManagePage.expectDeleteConfirmationContent();
  }

  async executeDeleteClient002CancelClientDeletion(): Promise<void> {
    const client = await this.createClientForDeletion();
    await this.searchAndOpenDeleteDialog(client.firstName);

    await this.clientManagePage.clickDeleteConfirmationCancel();
    await this.clientManagePage.expectDeleteConfirmationDialogClosed();

    await this.clientManagePage.searchClient(client.firstName);
    await this.clientManagePage.expectAnyClientNameContains(client.firstName);
  }

  async executeDeleteClient003CloseDeleteConfirmationDialogUsingCloseIcon(): Promise<void> {
    const client = await this.createClientForDeletion();
    await this.searchAndOpenDeleteDialog(client.firstName);

    await this.clientManagePage.clickDeleteConfirmationClose();
    await this.clientManagePage.expectDeleteConfirmationDialogClosed();

    await this.clientManagePage.searchClient(client.firstName);
    await this.clientManagePage.expectAnyClientNameContains(client.firstName);
  }

  async executeDeleteClient004DeleteClientSuccessfully(): Promise<void> {
    const client = await this.createClientForDeletion();
    await this.searchAndOpenDeleteDialog(client.firstName);

    await this.clientManagePage.clickDeleteConfirmationYes();
    await this.clientManagePage.expectDeleteConfirmationDialogClosed();
    await this.clientManagePage.expectDeleteClientSuccessVisible();

    await this.ensureClientNotVisible(client.firstName);
  }

  async executeDeleteClient005VerifyDeletedClientCannotBeFound(): Promise<void> {
    const client = await this.createClientForDeletion();
    await this.searchAndOpenDeleteDialog(client.firstName);
    await this.clientManagePage.clickDeleteConfirmationYes();
    await this.clientManagePage.expectDeleteConfirmationDialogClosed();

    await this.ensureClientNotVisible(client.firstName);
  }

  async executeDeleteClient006DeleteActionIsAvailableFromActionMenu(): Promise<void> {
    const client = await this.createClientForDeletion();
    await this.openClientManagementPage();
    await this.clientManagePage.searchClient(client.firstName);
    await this.clientManagePage.openActionMenuForClientName(client.firstName);
    await this.clientManagePage.expectActionMenuExpanded();
  }

  async executeDeleteClient007ConfirmationDialogContentValidation(): Promise<void> {
    const client = await this.createClientForDeletion();
    await this.searchAndOpenDeleteDialog(client.firstName);
    await this.clientManagePage.expectDeleteConfirmationContent();
  }

  async executeDeleteClient008DeleteDialogClosesAfterSuccessfulDeletion(): Promise<void> {
    const client = await this.createClientForDeletion();
    await this.searchAndOpenDeleteDialog(client.firstName);

    await this.clientManagePage.clickDeleteConfirmationYes();
    await this.clientManagePage.expectDeleteConfirmationDialogClosed();
    await this.clientManagePage.expectDeleteClientSuccessVisible();

    await this.ensureClientNotVisible(client.firstName);
  }

  async executeDeleteClient009DeleteOneClientDoesNotAffectOtherClients(): Promise<void> {
    const clientA = await this.createClientForDeletion();
    const clientB = await this.createClientForDeletion();

    await this.searchAndOpenDeleteDialog(clientA.firstName);
    await this.clientManagePage.clickDeleteConfirmationYes();
    await this.clientManagePage.expectDeleteConfirmationDialogClosed();
    await this.ensureClientNotVisible(clientA.firstName);

    await this.clientManagePage.searchClient(clientB.firstName);
    await this.clientManagePage.expectAnyClientNameContains(clientB.firstName);
  }

  async executeDeleteClient010SearchResultUpdatesAfterDeletion(): Promise<void> {
    const client = await this.createClientForDeletion();
    await this.searchAndOpenDeleteDialog(client.firstName);
    await this.clientManagePage.clickDeleteConfirmationYes();
    await this.clientManagePage.expectDeleteConfirmationDialogClosed();

    await this.ensureClientNotVisible(client.firstName);
  }

  async executeDeleteClient011ActionMenuClosesAfterSelectingDelete(): Promise<void> {
    const client = await this.createClientForDeletion();
    await this.openClientManagementPage();
    await this.clientManagePage.searchClient(client.firstName);
    await this.clientManagePage.openActionMenuForClientName(client.firstName);
    await this.clientManagePage.clickDeleteOption();

    await this.clientManagePage.expectActionMenuClosed();
    await this.clientManagePage.expectDeleteConfirmationDialogVisible();
  }

  async executeDeleteClient012DeleteClientFromFilteredSearchResult(): Promise<void> {
    const client = await this.createClientForDeletion();
    await this.searchAndOpenDeleteDialog(client.firstName);
    await this.clientManagePage.clickDeleteConfirmationYes();
    await this.clientManagePage.expectDeleteConfirmationDialogClosed();
    await this.clientManagePage.expectDeleteClientSuccessVisible();

    await this.ensureClientNotVisible(client.firstName);
  }

  private async ensureClientNotVisible(clientNameKeyword: string): Promise<void> {
    await this.clientManagePage.searchClient(clientNameKeyword);

    try {
      await this.clientManagePage.expectNoClientNameContains(clientNameKeyword);
      return;
    } catch {
      await this.page.reload({ waitUntil: 'domcontentloaded' });
      await this.openClientManagementPage();
      await this.clientManagePage.searchClient(clientNameKeyword);
      await this.clientManagePage.expectNoClientNameContains(clientNameKeyword);
    }
  }

  private async searchAndOpenDeleteDialog(clientNameKeyword: string): Promise<void> {
    await this.openClientManagementPage();
    await this.clientManagePage.searchClient(clientNameKeyword);
    await this.clientManagePage.openActionMenuForClientName(clientNameKeyword);
    await this.clientManagePage.expectActionMenuExpanded();
    await this.clientManagePage.clickDeleteOption();
    await this.clientManagePage.expectDeleteConfirmationDialogVisible();
  }

  private async createClientForDeletion(): Promise<ManagedClient> {
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const firstName = `Delete${suffix}`;
    const lastName = 'Candidate';

    await this.addClientWorkflow.executeAddClientWithMandatoryFields(
      {
        firstName,
        lastName,
        email: `delete.client.${suffix}@test.com`,
        mobile: '0412345678',
      },
      '123',
    );

    return {
      firstName,
      fullName: `${firstName} ${lastName}`,
    };
  }

  private async openClientManagementPage(): Promise<void> {
    await this.leftMenu.navigateIfNeeded('CLIENTS_MANAGE' as MenuPathKey, /\/ndis\/client\/list\/?/i);
    await this.clientManagePage.dismissTransientOverlays();
    await this.clientManagePage.expectPageReady();
    await this.clientManagePage.expectBreadcrumb('Clients > Manage');
    await this.clientManagePage.expectAddClientButtonVisible();
    await this.clientManagePage.expectAddClientButtonEnabled();
  }
}
