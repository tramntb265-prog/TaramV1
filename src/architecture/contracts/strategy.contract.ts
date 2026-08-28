export interface StrategyContract<TInput, TResult = void> {
  readonly key: string;
  execute(input: TInput): Promise<TResult>;
}
