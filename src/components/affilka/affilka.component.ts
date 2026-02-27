import { AffilkaInterface } from '@bsgg/components/affilka/affilka.interface';
import {
  ActivityReport,
  AffilkaExportResponse,
  AffilkaPlayer,
  AffilkaPlayerInfo,
  AffilkaPlayersExportResponse,
} from '@bsgg/components/affilka/affilka.types';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import crypto from 'crypto';

export class AffilkaComponent implements AffilkaInterface {
  private readonly logger: Logger;
  private apiClient: AxiosInstance;
  private apiKey: string;
  private secretKey: string;

  constructor(rpc: RpcComponent) {
    this.logger = new Logger('Affilka');
    this.apiKey = config.get('affilka.apiKey');
    this.secretKey = config.get('affilka.privateKey');

    this.apiClient = axios.create({
      baseURL: config.get('affilka.baseURL'),
    });

    // Add a request interceptor
    this.apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      if (config.data) {
        const payload = JSON.stringify(config.data);
        config.data = payload;
        config.headers['Content-Type'] = 'application/json';
        config.headers['X-Authorization-Sign'] = crypto
          .createHmac('sha512', this.secretKey)
          .update(payload)
          .digest('hex');
        config.headers['X-Authorization-Key'] = this.apiKey;
      }

      return config;
    });

    rpc.registerHandler(RpcCommand.ExportAffilkaActivity, (data) =>
      this.exportPlayerActivities(data as ActivityReport),
    );

    rpc.registerHandler(RpcCommand.ExportAffilkaPlayers, (data) =>
      this.exportPlayers(data as { players: AffilkaPlayer[] }),
    );
  }

  /**
   * The function `exportPlayers` exports a list of users to an API in a specific format and returns a boolean indicating
   * whether the export was successful or not.
   * @param {object} payload - payload to send to affilka. ({ players: AffilkaPlayer[] })
   * properties:
   * @returns The function `exportPlayers` returns a Promise that resolves to a boolean value.
   */
  public async exportPlayers(payload: {
    players: AffilkaPlayer[];
  }): Promise<AffilkaPlayersExportResponse> {
    try {
      const { status, statusText, data } = await this.apiClient.post<AffilkaPlayerInfo[]>(
        'v1/players',
        payload,
      );
      this.logger.info(`Response[${status}-${statusText}], data: ${JSON.stringify(data)}`);
      const mapping = data.reduce((map, item) => {
        map[item.id] = item.stag;
        return map;
      }, {});
      return { result: 'Success', mapping };
    } catch (e) {
      this.logger.info(e);
      return { result: 'Failure', message: (e as Error).message, mapping: {} };
    }
  }

  /**
   * The function exports player activities by sending a POST request to the 'v1/activity' endpoint with the provided
   * payload, and logs the response and any errors.
   * @param {ActivityReport} payload - The `payload` parameter is of type `ActivityReport`. It is an object that contains
   * the data to be exported.
   * @returns a number. If the try block is successful, it will return 1. If there is an error (caught in the catch block),
   * it will return 0.
   */
  private async exportPlayerActivities(payload: ActivityReport): Promise<AffilkaExportResponse> {
    try {
      const response = await this.apiClient.post('v1/activity', payload);
      this.logger.info(
        `Response[${response.status}-${response.statusText}], data: ${JSON.stringify(
          response.data,
        )}`,
      );
      return { result: 'Success' };
    } catch (e) {
      this.logger.info(e);
      return { result: 'Failure', message: (e as Error).message };
    }
  }
}
