import {SignData,} from '@bsgg/components/savvix-pay/savvix-pay.types';

export interface OddinInterface {
  init(): Promise<void>;

  post<T>(endpoint: string, data: SignData): Promise<T>;

  get<T>(endpoint: string, params: { order: string; page: number; take: number }): Promise<T>;
}
