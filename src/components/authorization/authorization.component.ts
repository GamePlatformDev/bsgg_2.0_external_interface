import {
  AUTHORIZATION_REQUEST_WORKER,
  AUTHORIZATION_RESPONSE_INTERNAL,
  AuthorizationRpcCommands,
} from '@bsgg/components/authorization/authorization.constants';
import {
  ActivateAccountType,
  CustodialRegistrationInput,
} from '@bsgg/components/authorization/authorization.types';
import { IncomingRpcMessage, RabbitmqComponent } from '@bsgg/components/common/rabbitmq';
import { Logger } from '@bsgg/lib/logger';

export default class AuthorizationComponent {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('Authorization');
    this.rabbitmq = rabbitmq;
  }

  async init() {
    await this.rabbitmq.setup(AUTHORIZATION_RESPONSE_INTERNAL);
    await this.rabbitmq.consume(AUTHORIZATION_RESPONSE_INTERNAL, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[Authorization]: Response received for ${cmd}`);
    });

    this.logger.info('RPC server is up and running');
  }

  public async register(input: CustodialRegistrationInput): Promise<{ registration: string }> {
    return (await this.rabbitmq.rpc(
      AUTHORIZATION_REQUEST_WORKER,
      {
        cmd: AuthorizationRpcCommands.Register,
        data: {
          ...input,
        },
      },
      AUTHORIZATION_RESPONSE_INTERNAL.queue,
    )) as { registration: string };
  }

  public async activateAccount(code: string, ip: string): Promise<ActivateAccountType> {
    return (await this.rabbitmq.rpc(
      AUTHORIZATION_REQUEST_WORKER,
      {
        cmd: AuthorizationRpcCommands.ActivateAccount,
        data: {
          code,
          ip,
        },
      },
      AUTHORIZATION_RESPONSE_INTERNAL.queue,
    )) as ActivateAccountType;
  }
}
