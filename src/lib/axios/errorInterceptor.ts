import { Logger } from '@bsgg/lib/logger';
import { AxiosError } from 'axios';

export function getErrorInterceptor(logger: Logger) {
  return (error: AxiosError) => {
    const { response } = error as AxiosError<{ message: string }>;
    const message = response?.data?.message ?? response?.statusText ?? error.message;
    logger.error(`Request failed ${response?.status ?? 'N/A'}: ${message}`, response?.data);
    const err = new Error(`${response?.status}: ${message}`);
    return Promise.reject(err);
  };
}
