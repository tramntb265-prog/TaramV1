import { test } from '../../src/fixtures/fixture.js';
import { ClientManageDeleteWorkflow } from '../../src/workflows/client-management/clientManageDelete.workflow.js';

test.describe('@ClientsManage Client Management Delete', () => {
    test.describe.configure({ timeout: 120000 });

    test('DELETE_CLIENT_001 Open Delete Confirmation dialog', async ({ appPage, leftMenu }) => {
        const workflow = new ClientManageDeleteWorkflow(appPage, leftMenu);
        await workflow.executeDeleteClient001OpenDeleteConfirmationDialog();
    });

    test('DELETE_CLIENT_002 Cancel client deletion', async ({ appPage, leftMenu }) => {
        const workflow = new ClientManageDeleteWorkflow(appPage, leftMenu);
        await workflow.executeDeleteClient002CancelClientDeletion();
    });

    test('DELETE_CLIENT_003 Close Delete Confirmation dialog using Close icon', async ({ appPage, leftMenu }) => {
        const workflow = new ClientManageDeleteWorkflow(appPage, leftMenu);
        await workflow.executeDeleteClient003CloseDeleteConfirmationDialogUsingCloseIcon();
    });

    test('DELETE_CLIENT_004 Delete client successfully', async ({ appPage, leftMenu }) => {
        const workflow = new ClientManageDeleteWorkflow(appPage, leftMenu);
        await workflow.executeDeleteClient004DeleteClientSuccessfully();
    });

    test('DELETE_CLIENT_006 Delete action is available from Action menu', async ({ appPage, leftMenu }) => {
        const workflow = new ClientManageDeleteWorkflow(appPage, leftMenu);
        await workflow.executeDeleteClient006DeleteActionIsAvailableFromActionMenu();
    });

    test('DELETE_CLIENT_007 Confirmation dialog content validation', async ({ appPage, leftMenu }) => {
        const workflow = new ClientManageDeleteWorkflow(appPage, leftMenu);
        await workflow.executeDeleteClient007ConfirmationDialogContentValidation();
    });

    test('DELETE_CLIENT_008 Delete dialog closes after successful deletion', async ({ appPage, leftMenu }) => {
        const workflow = new ClientManageDeleteWorkflow(appPage, leftMenu);
        await workflow.executeDeleteClient008DeleteDialogClosesAfterSuccessfulDeletion();
    });

    test('DELETE_CLIENT_009 Delete one client does not affect other clients', async ({ appPage, leftMenu }) => {
        const workflow = new ClientManageDeleteWorkflow(appPage, leftMenu);
        await workflow.executeDeleteClient009DeleteOneClientDoesNotAffectOtherClients();
    });

    test('DELETE_CLIENT_010 Search result updates after deletion', async ({ appPage, leftMenu }) => {
        const workflow = new ClientManageDeleteWorkflow(appPage, leftMenu);
        await workflow.executeDeleteClient010SearchResultUpdatesAfterDeletion();
    });

    test('DELETE_CLIENT_011 Action menu closes after selecting Delete', async ({ appPage, leftMenu }) => {
        const workflow = new ClientManageDeleteWorkflow(appPage, leftMenu);
        await workflow.executeDeleteClient011ActionMenuClosesAfterSelectingDelete();
    });

    test('DELETE_CLIENT_012 Delete client from filtered search result', async ({ appPage, leftMenu }) => {
        const workflow = new ClientManageDeleteWorkflow(appPage, leftMenu);
        await workflow.executeDeleteClient012DeleteClientFromFilteredSearchResult();
    });
});
