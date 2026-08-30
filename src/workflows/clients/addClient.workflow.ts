import type { Page } from '@playwright/test';
import { MenuPathKey } from '../../constant/pageConst.js';
import { WorkflowContract } from '../../architecture/contracts/workflow.contract.js';
import { LeftMenuPage } from '../../ui/common/leftMenu.page.js';
import { ClientsManagePage } from '../../ui/client-management/ClientManage.page.js';
import { AddClientModal, AddClientProfileData } from '../../ui/client-management/AddClient.dialog.js';

export class AddClientWorkflow implements WorkflowContract<void> {
  private readonly clientManagePage: ClientsManagePage;
  private readonly addClientModal: AddClientModal;

  constructor(
    private readonly page: Page,
    private readonly leftMenu: LeftMenuPage,
  ) {
    this.clientManagePage = new ClientsManagePage(page);
    this.addClientModal = new AddClientModal(page);
  }

  async execute(): Promise<void> {
    await this.executeOpenAddClientDialog();
  }

  async executeOpenAddClientDialog(): Promise<void> {
    await this.openAddClientDialog();
    await this.addClientModal.expectAllFieldsDisplayed();
  }

  async executeValidateMandatoryFields(): Promise<void> {
    await this.openAddClientDialog();
    await this.addClientModal.clickSave();

    await this.addClientModal.expectRequiredErrors(['firstName', 'lastName', 'email', 'mobile']);
    await this.addClientModal.expectNoRequiredErrorFor(['primaryLanguage', 'ndisNumber', 'address']);
    await this.addClientModal.expectRemainOpened();
  }

  async executeValidateEmailFormat(profile: AddClientProfileData): Promise<void> {
    await this.openAddClientDialog();
    await this.addClientModal.fillClientProfile(profile);
    await this.addClientModal.clickSave();

    await this.addClientModal.expectValidationMessage('email', 'Email must be a valid email');
    await this.addClientModal.expectNoRequiredErrorsFor(['firstName', 'lastName', 'mobile']);
    await this.addClientModal.expectRemainOpened();
  }

  async executeValidateMobileLength(profile: AddClientProfileData): Promise<void> {
    await this.openAddClientDialog();
    await this.addClientModal.fillClientProfile(profile);
    await this.addClientModal.clickSave();

    await this.addClientModal.expectValidationMessage('mobile', 'Must be exactly 10 digits');
    await this.addClientModal.expectNoRequiredErrorsFor(['firstName', 'lastName', 'email']);
    await this.addClientModal.expectRemainOpened();
  }

  async executeValidateNdisNumber(profile: AddClientProfileData): Promise<void> {
    await this.openAddClientDialog();
    await this.addClientModal.fillClientProfile(profile);
    await this.addClientModal.clickSave();

    await this.addClientModal.expectFieldInvalid('ndisNumber');
    await this.addClientModal.expectNoRequiredErrorsFor(['firstName', 'lastName', 'email', 'mobile']);
    await this.addClientModal.expectRemainOpened();
  }

  async executeAddClientWithMandatoryFields(profile: AddClientProfileData, addressKeyword: string): Promise<void> {
    await this.openAddClientDialog();
    await this.addClientModal.fillClientProfile(profile);
    await this.addClientModal.selectAddressByKeyword(addressKeyword);
    await this.addClientModal.clickSave();

    await this.addClientModal.expectClosed();
    await this.clientManagePage.expectAddClientSuccessVisible();

    await this.clientManagePage.searchClient(profile.firstName);
    await this.clientManagePage.expectAnyClientNameContains(profile.firstName);
  }

  async executeAddClientWithAllFields(profile: AddClientProfileData, addressKeyword: string): Promise<void> {
    await this.openAddClientDialog();
    await this.addClientModal.fillClientProfile(profile);
    await this.addClientModal.selectAddressByKeyword(addressKeyword);
    await this.addClientModal.clickSave();

    await this.addClientModal.expectClosed();
    await this.clientManagePage.expectAddClientSuccessVisible();

    await this.clientManagePage.searchClient(profile.firstName);
    await this.clientManagePage.expectAnyClientNameContains(profile.firstName);
  }

  private async openClientManagementPage(): Promise<void> {
    await this.leftMenu.navigateIfNeeded('CLIENTS_MANAGE' as MenuPathKey, /\/ndis\/client\/list\/?/i);
    await this.clientManagePage.dismissTransientOverlays();
    await this.clientManagePage.expectPageReady();
    await this.clientManagePage.expectBreadcrumb('Clients > Manage');
    await this.clientManagePage.expectAddClientButtonVisible();
    await this.clientManagePage.expectAddClientButtonEnabled();
  }

  private async openAddClientDialog(): Promise<void> {
    await this.openClientManagementPage();
    await this.clientManagePage.clickAddClient();
    await this.addClientModal.expectLoaded();
  }
}
