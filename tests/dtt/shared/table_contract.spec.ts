import type { Page } from '@playwright/test';
import { test } from '../../../src/fixtures/fixture.js';
import { TableContractWorkflow } from '../../../src/workflows/shared/tableContract.workflow.js';
import type { LeftMenuPage } from '../../../src/ui/common/leftMenu.page.js';

type SharedFixtureInput = {
  appPage: Page;
  leftMenu: LeftMenuPage;
};

type RegisterTableContractSuiteInput = {
  suiteName: string;
  createWorkflow: (fixtures: SharedFixtureInput) => TableContractWorkflow;
};

export function registerTableContractSuite(input: RegisterTableContractSuiteInput): void {
  test.describe(input.suiteName, () => {
    test('TABLE_CONTRACT_001 Render table structure', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      await workflow.executeTableContract001RenderTableStructure();
    });

    test('TABLE_CONTRACT_002 Render records within active page size', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsPagination(), 'Pagination capability is not enabled in this adapter.');
      await workflow.executeTableContract002RenderRecordsWithinConfiguredPageSize();
    });

    test('TABLE_CONTRACT_003 Display pagination controls', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsPagination(), 'Pagination capability is not enabled in this adapter.');
      await workflow.executeTableContract003DisplayPaginationControls();
    });

    test('TABLE_CONTRACT_004 Change rows-per-page value', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsPagination(), 'Pagination capability is not enabled in this adapter.');
      await workflow.executeTableContract004ChangeRowsPerPageValue();
    });

    test('TABLE_CONTRACT_005 Navigate to next page', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsPagination(), 'Pagination capability is not enabled in this adapter.');
      await workflow.executeTableContract005NavigateToNextPage();
    });

    test('TABLE_CONTRACT_006 Navigate to previous page', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsPagination(), 'Pagination capability is not enabled in this adapter.');
      await workflow.executeTableContract006NavigateToPreviousPage();
    });

    test('TABLE_CONTRACT_007 Navigate directly to first page', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsPagination(), 'Pagination capability is not enabled in this adapter.');
      await workflow.executeTableContract007NavigateDirectlyToFirstPage();
    });

    test('TABLE_CONTRACT_008 Navigate directly to last page', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsPagination(), 'Pagination capability is not enabled in this adapter.');
      await workflow.executeTableContract008NavigateDirectlyToLastPage();
    });

    test('TABLE_CONTRACT_009 Reset position after rows-per-page change', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsPagination(), 'Pagination capability is not enabled in this adapter.');
      await workflow.executeTableContract009ResetPositionAfterRowsPerPageChange();
    });

    test('TABLE_CONTRACT_010 Keep row set consistent after forward and backward navigation', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsPagination(), 'Pagination capability is not enabled in this adapter.');
      await workflow.executeTableContract010KeepRowSetConsistentAfterForwardAndBackwardNavigation();
    });

    test('TABLE_CONTRACT_011 Show empty state when dataset has no records', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      await workflow.executeTableContract011ShowEmptyStateWhenDatasetHasNoRecords();
    });

    test('TABLE_CONTRACT_012 Open toggle columns menu', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsColumnToggle(), 'Column toggle capability is not enabled in this adapter.');
      await workflow.executeTableContract012OpenToggleColumnsMenu();
    });

    test('TABLE_CONTRACT_013 Verify configurable columns are listed once', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsColumnToggle(), 'Column toggle capability is not enabled in this adapter.');
      await workflow.executeTableContract013VerifyConfigurableColumnsAreListedOnce();
    });

    test('TABLE_CONTRACT_014 Toggle one configured column off and on', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsColumnToggle(), 'Column toggle capability is not enabled in this adapter.');
      await workflow.executeTableContract014ToggleOneConfiguredColumnOffAndOn();
    });

    test('TABLE_CONTRACT_015 Hide multiple optional columns', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsColumnToggle(), 'Column toggle capability is not enabled in this adapter.');
      await workflow.executeTableContract015HideMultipleOptionalColumns();
    });

    test('TABLE_CONTRACT_016 Restore hidden columns individually', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsColumnToggle(), 'Column toggle capability is not enabled in this adapter.');
      await workflow.executeTableContract016RestoreHiddenColumnsIndividually();
    });

    test('TABLE_CONTRACT_017 Verify toggle state reflects table state', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsColumnToggle(), 'Column toggle capability is not enabled in this adapter.');
      await workflow.executeTableContract017VerifyToggleStateReflectsTableState();
    });

    test('TABLE_CONTRACT_018 Verify column visibility persists after menu closes', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsColumnToggle(), 'Column toggle capability is not enabled in this adapter.');
      await workflow.executeTableContract018VerifyColumnVisibilityPersistsAfterMenuCloses();
    });

    test('TABLE_CONTRACT_019 Verify column visibility after refresh', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsColumnToggle(), 'Column toggle capability is not enabled in this adapter.');
      await workflow.executeTableContract019VerifyColumnVisibilityAfterRefresh();
    });

    test('TABLE_CONTRACT_020 Verify table remains functional after hiding columns', async ({ appPage, leftMenu }) => {
      const workflow = input.createWorkflow({ appPage, leftMenu });
      test.skip(!workflow.supportsColumnToggle(), 'Column toggle capability is not enabled in this adapter.');
      await workflow.executeTableContract020VerifyTableRemainsFunctionalAfterHidingColumns();
    });
  });
}
