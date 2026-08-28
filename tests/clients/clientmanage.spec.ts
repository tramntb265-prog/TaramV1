import { test } from '../../src/fixtures/fixture.js';
import { ClientManageWorkflow } from '../../src/workflows/client-management/clientManage.workflow.js';

test.describe('@ClientsManage Client Management', () => {
	test('CM_001 Open Client Management page', async ({ appPage, leftMenu }) => {
		const workflow = new ClientManageWorkflow(appPage, leftMenu);
		await workflow.execute();
	});

	test('CM_002 Open Client Detail page from Client table', async ({ appPage, leftMenu }) => {
		const workflow = new ClientManageWorkflow(appPage, leftMenu);
		await workflow.executeOpenClientDetailByName('achu2 lastname');
	});

	test('CM_003 Search client and open Client Detail page', async ({ appPage, leftMenu }) => {
		const workflow = new ClientManageWorkflow(appPage, leftMenu);
		await workflow.executeSearchAndOpenClientDetail('achu2 lastname', 'achu2 lastname');
	});

	test('CM_004 Open Client Action Menu', async ({ appPage, leftMenu }) => {
		const workflow = new ClientManageWorkflow(appPage, leftMenu);
		await workflow.executeOpenActionMenuForClient('achu2 lastname');
	});

	test('CM_005 Open Client Action Menu and click View', async ({ appPage, leftMenu }) => {
		const workflow = new ClientManageWorkflow(appPage, leftMenu);
		await workflow.executeOpenClientDetailFromActionMenu('achu2 lastname');
	});
});
