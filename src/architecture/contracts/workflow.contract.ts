export interface WorkflowContract<TInput, TResult = void> {
  execute(input: TInput): Promise<TResult>;
}
