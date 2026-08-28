export interface VerificationContract<TExpected, TResult = void> {
  verify(expected: TExpected): Promise<TResult>;
}
