import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { getErrorInterceptor } from '@bsgg/lib/axios';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance } from 'axios';

import {
  FingerprintConfig,
  GetVisitorsResponse,
  Visit,
  VisitorRequestInput,
} from './fingerprint.types';

export class FingerprintComponent {
  private readonly apiClient: AxiosInstance;
  private readonly logger = new Logger('Fingerprint');

  constructor(rpc: RpcComponent, config: FingerprintConfig) {
    const { baseURL, secretKey } = config;
    this.apiClient = axios.create({ baseURL });
    this.apiClient.interceptors.request.use((config) => {
      config.headers['Auth-API-Key'] = secretKey;
      return config;
    });

    const errorInterceptor = getErrorInterceptor(this.logger);
    this.apiClient.interceptors.response.use((response) => response, errorInterceptor);

    rpc.registerHandler(RpcCommand.VerifyVisitorRequest, async (data) => {
      const visit = await this.getVisitorRequest(data as VisitorRequestInput);
      return { visit };
    });
  }

  async getVisitorRequest(input: VisitorRequestInput): Promise<Visit | null> {
    const { visitorId, requestId } = input;
    const response = await this.apiClient.get<GetVisitorsResponse>(`/visitors/${visitorId}`, {
      params: { requestId },
    });
    const { data } = response;
    return data.visits[0] ?? null;
  }
}
