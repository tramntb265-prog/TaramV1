import type { ExecutionContextContract } from './executionContext.contract.js';

export interface OperationContract<TSpecification, TResult = void> {
  execute(specification: TSpecification, context: ExecutionContextContract): Promise<TResult>;
}
