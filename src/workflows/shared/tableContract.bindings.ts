import type { Locator, Page } from '@playwright/test';
import { MenuPathKey } from '../../constant/pageConst.js';
import type { TableContractAdapter } from '../../architecture/contracts/tableContract.adapter.js';
import { TableContractWorkflow } from './tableContract.workflow.js';
import { ClientsManagePage } from '../../ui/client-management/ClientManage.page.js';
import { QuotesManagePage } from '../../ui/quote-management/QuoteManage.page.js';
import type { LeftMenuPage } from '../../ui/common/leftMenu.page.js';

export type TableContractFixtureInput = {
  appPage: Page;
  leftMenu: LeftMenuPage;
};

export function createClientManageTableContractWorkflow(fixtures: TableContractFixtureInput): TableContractWorkflow {
  const adapter = createClientManageTableAdapter(fixtures);
  return new TableContractWorkflow(adapter);
}

export function createQuotesManageTableContractWorkflow(fixtures: TableContractFixtureInput): TableContractWorkflow {
  const adapter = createQuotesManageTableAdapter(fixtures);
  return new TableContractWorkflow(adapter);
}

function createClientManageTableAdapter(fixtures: TableContractFixtureInput): TableContractAdapter {
  const pageObject = new ClientsManagePage(fixtures.appPage);

  return {
    table: pageObject.tableComponent,
    capabilities: {
      supportsPagination: true,
      supportsColumnToggle: true,
    },
    dataset: {
      rowsPerPageSmall: '20',
      rowsPerPageLarge: '50',
      toggleColumnLabel: 'Email',
    },
    async open(): Promise<void> {
      await fixtures.leftMenu.navigateIfNeeded('CLIENTS_MANAGE' as MenuPathKey, /\/ndis\/client\/list\/?/i);
      await pageObject.dismissTransientOverlays();
      await pageObject.expectPageReady();
      await pageObject.expectClientsTableVisible();
    },
    async openToggleMenu(): Promise<void> {
      await pageObject.viewButton.click();
      await pageObject.tableComponent.expectToggleMenuVisible();
    },
    async resetState(): Promise<void> {
      await pageObject.searchClient('');
      await pageObject.expectClientsTableVisible();
    },
    async refreshPage(): Promise<void> {
      await pageObject.page.reload({ waitUntil: 'domcontentloaded' });
    },
    async prepareEmptyState(): Promise<void> {
      await pageObject.searchClient('__table_contract_no_result_keyword__');
    },
    async getRowIdentity(row: Locator): Promise<string> {
      const name = await pageObject.tableComponent.getCellText(row, 'Name').catch(() => '');
      const email = await pageObject.tableComponent.getCellText(row, 'Email').catch(() => '');
      return `${name}|${email}`.trim();
    },
  };
}

function createQuotesManageTableAdapter(fixtures: TableContractFixtureInput): TableContractAdapter {
  const pageObject = new QuotesManagePage(fixtures.appPage);

  return {
    table: pageObject.tableComponent,
    capabilities: {
      supportsPagination: true,
      supportsColumnToggle: true,
    },
    dataset: {
      rowsPerPageSmall: '20',
      rowsPerPageLarge: '50',
      toggleColumnLabel: 'Status',
    },
    async open(): Promise<void> {
      await fixtures.leftMenu.navigateTo('QUOTES_MANAGE');
      await pageObject.dismissTransientOverlays();
      await pageObject.expectPageReady();
      await pageObject.expectQuotesTableVisible();
    },
    async openToggleMenu(): Promise<void> {
      await pageObject.viewButton.click();
      await pageObject.tableComponent.expectToggleMenuVisible();
    },
    async resetState(): Promise<void> {
      await pageObject.searchQuote('');
      await pageObject.expectQuotesTableVisible();
    },
    async refreshPage(): Promise<void> {
      await pageObject.page.reload({ waitUntil: 'domcontentloaded' });
    },
    async prepareEmptyState(): Promise<void> {
      await pageObject.searchQuote('__table_contract_no_result_keyword__');
    },
    async getRowIdentity(row: Locator): Promise<string> {
      return (await row.innerText()).replace(/\s+/g, ' ').trim();
    },
  };
}