import { test } from '../../src/fixtures/fixture.js';
import { AddClientWorkflow } from '../../src/workflows/clients/addClient.workflow.js';

function uniqueSuffix(): string {
  return `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

test.describe('@Responsive AddClient Mobile', () => {
  test('MOBILE_ADD_CLIENT_001 Open Add Client dialog on mobile', async ({ appPage, leftMenu }) => {
    const workflow = new AddClientWorkflow(appPage, leftMenu);
    await workflow.executeOpenAddClientDialog();
  });

  test('MOBILE_ADD_CLIENT_002 Validate mandatory fields on mobile', async ({ appPage, leftMenu }) => {
    const workflow = new AddClientWorkflow(appPage, leftMenu);
    await workflow.executeValidateMandatoryFields();
  });

  test('MOBILE_ADD_CLIENT_003 Add client successfully on mobile', async ({ appPage, leftMenu }) => {
    const suffix = uniqueSuffix();
    const workflow = new AddClientWorkflow(appPage, leftMenu);
    await workflow.executeAddClientWithMandatoryFields(
      {
        firstName: `MobileUser${suffix}`,
        lastName: 'Test',
        email: `mobile.client.${suffix}@test.com`,
        mobile: '0412345678',
      },
      '123',
    );
  });
});
