import { test } from '../../src/fixtures/fixture.js';
import { ClientManageSearchWorkflow } from '../../src/workflows/client-management/clientManageSearch.workflow.js';

test.describe('@ClientsManage Client Management Search', () => {
  test('TS_CM_SRCH_01 Search client with exact match', async ({ appPage, leftMenu }) => {
    const workflow = new ClientManageSearchWorkflow(appPage, leftMenu);
    await workflow.executeExactMatchSearch('Noi noi lastname', 'Noi noi lastname');
  });

  test('TS_CM_SRCH_02 Search client with partial match', async ({ appPage, leftMenu }) => {
    const workflow = new ClientManageSearchWorkflow(appPage, leftMenu);
    await workflow.executeSearchAcrossFields('achu');
  });

  test('TS_CM_SRCH_03 Search client without case sensitivity', async ({ appPage, leftMenu }) => {
    const workflow = new ClientManageSearchWorkflow(appPage, leftMenu);
    await workflow.executeSearchAcrossFields('NOI NOI');
  });

  test('TS_CM_SRCH_04 Search client across searchable fields', async ({ appPage, leftMenu }) => {
    const workflow = new ClientManageSearchWorkflow(appPage, leftMenu);
    await workflow.executeSearchAcrossFields('maximum12345');
  });

  test('TS_CM_SRCH_05 Search with non-existing keyword', async ({ appPage, leftMenu }) => {
    const workflow = new ClientManageSearchWorkflow(appPage, leftMenu);
    await workflow.executeSearchWithNoResults('invaliduser999');
  });

  test('TS_CM_SRCH_06 Search using special characters', async ({ appPage, leftMenu }) => {
    const workflow = new ClientManageSearchWorkflow(appPage, leftMenu);
    await workflow.executeSearchAcrossFields('testy132_noinoi^@yopmail.com');
  });

  test('TS_CM_SRCH_07 Clear search keyword', async ({ appPage, leftMenu }) => {
    const workflow = new ClientManageSearchWorkflow(appPage, leftMenu);
    await workflow.executeClearSearch('achu');
  });
});