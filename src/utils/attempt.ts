import type { Result } from '../types/result.ts';

export const toErrorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));

// Runs an operation that can throw. A thrown error becomes a failure result.
export const attempt = <T>(operation: () => T): Result<T> => {
  try {
    return { success: true, data: operation() };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
};

// The same as attempt, for an operation that returns a promise.
export const attemptAsync = async <T>(operation: () => Promise<T>): Promise<Result<T>> => {
  try {
    return { success: true, data: await operation() };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
};
