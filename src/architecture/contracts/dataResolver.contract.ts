import type { ExecutionContextContract } from './executionContext.contract.js';

export interface DataResolverContract<TInput, TResolved = TInput> {
  resolve(input: TInput, context: ExecutionContextContract): Promise<TResolved>;
}
