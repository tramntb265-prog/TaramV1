import { registerTableContractSuite } from '../shared/table_contract.spec.js';
import { createQuotesManageTableContractWorkflow } from '../../../src/workflows/shared/tableContract.bindings.js';

registerTableContractSuite({
  suiteName: '@QuotesManage Table Contract',
  createWorkflow: createQuotesManageTableContractWorkflow,
});
