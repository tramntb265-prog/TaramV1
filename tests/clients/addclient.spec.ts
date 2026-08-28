import { test } from '../../src/fixtures/fixture.js';
import { AddClientWorkflow } from '../../src/workflows/client-management/addClient.workflow.js';

const VALID_NDIS_NUMBER = process.env.TEST_VALID_NDIS_NUMBER;
const INVALID_NDIS_NUMBER = process.env.TEST_INVALID_NDIS_NUMBER ?? '<invalid>';

function uniqueSuffix(): string {
  return `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

test.describe('@ClientsManage Add Client', () => {
  test('ADD_CLIENT_001 Open Add Client dialog', async ({ appPage, leftMenu }) => {
    const workflow = new AddClientWorkflow(appPage, leftMenu);
    await workflow.executeOpenAddClientDialog();
  });

  test('ADD_CLIENT_002 Validate mandatory fields', async ({ appPage, leftMenu }) => {
    const workflow = new AddClientWorkflow(appPage, leftMenu);
    await workflow.executeValidateMandatoryFields();
  });

  test('ADD_CLIENT_003 Validate email format', async ({ appPage, leftMenu }) => {
    const workflow = new AddClientWorkflow(appPage, leftMenu);
    await workflow.executeValidateEmailFormat({
      firstName: 'John',
      lastName: 'Doe',
      email: 'testexample.com',
      mobile: '0412345678',
    });
  });

  test('ADD_CLIENT_004 Validate mobile length', async ({ appPage, leftMenu }) => {
    const workflow = new AddClientWorkflow(appPage, leftMenu);
    await workflow.executeValidateMobileLength({
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@test.com',
      mobile: '041234567',
    });
  });

  test('ADD_CLIENT_005 Validate NDIS number', async ({ appPage, leftMenu }) => {
    const workflow = new AddClientWorkflow(appPage, leftMenu);
    await workflow.executeValidateNdisNumber({
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@test.com',
      mobile: '0412345678',
      ndisNumber: INVALID_NDIS_NUMBER,
    });
  });

  test('ADD_CLIENT_006 Add client successfully with mandatory fields', async ({ appPage, leftMenu }) => {
    const suffix = uniqueSuffix();
    const uniqueFirstName = `John${suffix}`;
    const workflow = new AddClientWorkflow(appPage, leftMenu);
    await workflow.executeAddClientWithMandatoryFields({
      firstName: uniqueFirstName,
      lastName: 'Doe',
      email: `john.doe.${suffix}@test.com`,
      mobile: '0412345678',
    }, '123');
  });

  test('ADD_CLIENT_007 Add client successfully with all fields', async ({ appPage, leftMenu }) => {
    test.skip(!VALID_NDIS_NUMBER, 'Set TEST_VALID_NDIS_NUMBER for ADD_CLIENT_007 because CSV test data uses <valid> placeholder.');

    const suffix = uniqueSuffix();
    const uniqueFirstName = `John${suffix}`;
    const workflow = new AddClientWorkflow(appPage, leftMenu);
    await workflow.executeAddClientWithAllFields({
      firstName: uniqueFirstName,
      lastName: 'Doe',
      email: `john.doe.${suffix}@test.com`,
      mobile: '0412345678',
      language: 'English',
      ndisNumber: VALID_NDIS_NUMBER as string,
    }, '123');
  });
});
