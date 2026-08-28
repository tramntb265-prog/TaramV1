import type { Page } from '@playwright/test';
import type { LeftMenuPage } from '../../ui/common/leftMenu.page.js';
import type { TableContractAdapter } from '../../architecture/contracts/tableContract.adapter.js';
import { TableContractWorkflow } from './tableContract.workflow.js';

export type TableContractSharedFixtureInput = {
  appPage: Page;
  leftMenu: LeftMenuPage;
};

export type TableContractAdapterFactory = (
  fixtures: TableContractSharedFixtureInput
) => TableContractAdapter;

export function createTableContractWorkflowFromAdapterFactory(factory: TableContractAdapterFactory) {
  return (fixtures: TableContractSharedFixtureInput): TableContractWorkflow => {
    const adapter = factory(fixtures);
    return new TableContractWorkflow(adapter);
  };
}
