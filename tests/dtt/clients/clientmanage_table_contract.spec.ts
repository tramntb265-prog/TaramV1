import { registerTableContractSuite } from '../shared/table_contract.spec.js';
import { createClientManageTableContractWorkflow } from '../../../src/workflows/shared/tableContract.bindings.js';

registerTableContractSuite({
  suiteName: '@ClientsManage Table Contract',
  createWorkflow: createClientManageTableContractWorkflow,
});
