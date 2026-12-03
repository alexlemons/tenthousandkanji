import type { Result } from '../types';
import { toErrorMessage } from './attempt';

export const fetchJson = async (path: string, signal: AbortSignal): Promise<Result<unknown>> => {
  try {
    const response = await fetch(path, { signal });

    if (!response.ok) {
      return { success: false, error: `Request for ${path} failed with status ${response.status}.` };
    }

    return { success: true, data: await response.json() };
  } catch (error) {
    return { success: false, error: `Request for ${path} failed: ${toErrorMessage(error)}` };
  }
};