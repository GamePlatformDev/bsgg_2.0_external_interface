import {
  ODDIN_REQUEST,
  ODDIN_REQUEST_BACKEND,
  ODDIN_RESPONSE,
  OddinRpcCommands,
} from '@bsgg/components/oddin/oddin.constants';
import { OddinInterface } from '@bsgg/components/oddin/oddin.interface';
import {
  CreditUserBody,
  CreditUserResponse,
  DebitUserBody,
  DebitUserResponse,
  UserDetails,
} from '@bsgg/components/oddin/oddin.types';
import { RabbitmqComponent } from '@bsgg/components/rabbitmq';
import { IncomingRpcMessage, MessagePayload } from '@bsgg/components/rabbitmq/rabbitmq.types';
import { BETSWAP_REQUEST } from '@bsgg/constants/rabbitMq';
import { Logger } from '@bsgg/lib/logger';
import console from 'console';

export class OddinComponent implements OddinInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('Oddin');
    this.rabbitmq = rabbitmq;
  }

  async init() {
    await this.rabbitmq.setup(ODDIN_REQUEST);
    await this.rabbitmq.setup(ODDIN_REQUEST_BACKEND);
    await this.rabbitmq.setup(ODDIN_RESPONSE);
    await this.rabbitmq.consume(ODDIN_RESPONSE, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`Response received for ${cmd}`);
    });

    this.logger.info('RPC server is up and running');
  }

  public async getUserDetails(token: string): Promise<UserDetails> {
    try {
      const response = (await this.rabbitmq.rpc(
        ODDIN_REQUEST_BACKEND,
        { cmd: OddinRpcCommands.GetUserByJWT, data: token },
        ODDIN_RESPONSE.queue,
      )) as MessagePayload;
      const data = response.data as { userName: string; id: string };
      // return data as unknown;
      console.info(JSON.stringify(data));

      return {
        currency: 'USD',
        errorCode: 0,
        expirationSeconds: 0,
        language: 'en',
        nickname: data.userName,
        userId: data.id,
      };
    } catch (e) {
      console.error(e);
      return {
        currency: 'USD',
        errorCode: 1,
        errorMessage: 'User not found or token is invalid',
      };
    }
  }

  public async creditUser(request: CreditUserBody): Promise<CreditUserResponse> {
    const userDetails = await this.getUserDetails(request.token);
    if (userDetails.errorCode != 0) {
      return {
        errorCode: userDetails.errorCode,
        errorMessage: userDetails.errorMessage,
      };
    }
    try {
      const response = (await this.rabbitmq.rpc(
        BETSWAP_REQUEST,
        { cmd: OddinRpcCommands.OddinCreditUser, data: request },
        ODDIN_RESPONSE.queue,
      )) as MessagePayload;
      const data = response.data as unknown as CreditUserResponse;
      console.info(JSON.stringify(data));

      return {
        errorCode: data.errorCode,
        errorMessage: data.errorMessage,
        operatorTransactionId: data.operatorTransactionId,
      };
    } catch (e) {
      console.error(e);
      return {
        errorCode: -1,
        errorMessage: 'Backend unavailable',
      };
    }
  }

  public async debitUser(request: DebitUserBody): Promise<DebitUserResponse> {
    const userDetails = await this.getUserDetails(request.token);
    if (userDetails.errorCode != 0) {
      return {
        errorCode: userDetails.errorCode,
        errorMessage: userDetails.errorMessage,
      };
    }
    try {
      const response = (await this.rabbitmq.rpc(
        BETSWAP_REQUEST,
        { cmd: OddinRpcCommands.OddinDebitUser, data: request },
        ODDIN_RESPONSE.queue,
      )) as MessagePayload;
      const data = response.data as unknown as DebitUserResponse;
      console.info(JSON.stringify(data));

      return {
        errorCode: data.errorCode,
        errorMessage: data.errorMessage,
        operatorTransactionId: data.operatorTransactionId,
      };
    } catch (e) {
      console.error(e);
      return {
        errorCode: -1,
        errorMessage: 'Backend unavailable',
      };
    }
  }
}
