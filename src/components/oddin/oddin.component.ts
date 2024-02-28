import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcError } from '@bsgg/components/common/rabbitmq';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { OddinCurrencyMapping, OddinResultsMap } from '@bsgg/components/oddin/oddin.constants';
import { OddinInterface } from '@bsgg/components/oddin/oddin.interface';
import {
  JwtTokenMeta,
  OddinConfig,
  OddinCreditOperation,
  OddinDebitOperation,
  OddinProcessResult,
  OddinTokenPayload,
  OddinTxRpcResponse,
  OddinUser,
  ProcessOddinTxResult,
} from '@bsgg/components/oddin/oddin.types';
import { OddinError } from '@bsgg/components/oddin/oddin.utils';
import { BetswapCommands } from '@bsgg/constants/betswap';
import { Logger } from '@bsgg/lib/logger';
import jwt from 'jsonwebtoken';

export class OddinComponent implements OddinInterface {
  private readonly logger: Logger;
  private readonly betswap: BetswapComponent;
  private readonly rpc: RpcComponent;
  private readonly config: OddinConfig;

  constructor(betswap: BetswapComponent, rpc: RpcComponent, config: OddinConfig) {
    this.betswap = betswap;
    this.rpc = rpc;
    this.logger = new Logger('Oddin');
    this.config = config;

    this.rpc.registerHandler(RpcCommand.GetOddinToken, async (input: unknown) => {
      const oddinToken = await this.signOddinToken(input as OddinTokenPayload);
      return { oddinToken };
    });
  }

  async getBetswapUser(token: string): Promise<OddinUser> {
    const { userId, currencyCode, exp, iat } = this.decodeOddinToken(token);
    const user = await this.betswap.getUser({ id: userId }).catch((err: RpcError) => {
      this.logger.error(`Unable getting betswap user: ${err.message}`);
      throw new OddinError(OddinProcessResult.UserAccountError);
    });
    const currency = OddinCurrencyMapping[currencyCode] ?? currencyCode;
    return {
      userId: `${userId}_${currencyCode}`,
      nickname: user.userName,
      language: 'en',
      currency,
      expirationSeconds: exp ? exp - iat : 0,
      errorCode: 0,
    };
  }

  async creditUser(request: OddinCreditOperation): Promise<ProcessOddinTxResult> {
    const tokenPayload = this.decodeOddinToken(request.token);
    const currencyCode = tokenPayload.currencyCode ?? request.currency;
    const userId = tokenPayload.userId ?? request.userId;
    return this.betswap
      .sendRequest<OddinTxRpcResponse>(BetswapCommands.ProcessOddinCredit, {
        ...request,
        userId,
        currencyCode,
      })
      .then(OddinComponent.convertRpcResponse)
      .catch((err: RpcError) => {
        const errorCode = err.details?.code ?? -1;
        const errorMessage = err.details?.message ?? err.message;
        return { errorCode, errorMessage } as ProcessOddinTxResult;
      });
  }

  async debitUser(request: OddinDebitOperation): Promise<ProcessOddinTxResult> {
    const tokenPayload = this.decodeOddinToken(request.token);
    const currencyCode = tokenPayload.currencyCode ?? request.currency;
    const userId = tokenPayload.userId ?? request.userId;
    return this.betswap
      .sendRequest<OddinTxRpcResponse>(BetswapCommands.ProcessOddinDebit, {
        ...request,
        userId,
        currencyCode,
      })
      .then(OddinComponent.convertRpcResponse)
      .catch((err: RpcError) => {
        const errorCode = err.details?.code ?? -1;
        const errorMessage = err.details?.message ?? err.message;
        return { errorCode, errorMessage } as ProcessOddinTxResult;
      });
  }

  private signOddinToken(input: OddinTokenPayload) {
    const expiresIn = this.config.jwtExpire;
    const options = expiresIn ? { expiresIn } : {};
    const { userId, currencyCode } = input;
    const payload = { userId: `${userId}_${currencyCode}`, currencyCode };
    return jwt.sign(payload, this.config.jwtSecret, options);
  }

  authorizeOddinRequest(request: { ip: string; apiKey: string }): boolean {
    if (this.config.apiKey !== request.apiKey) return false;
    return this.config.ipList.includes(request.ip);
  }

  private decodeOddinToken(token: string): OddinTokenPayload & JwtTokenMeta {
    let payload: (OddinTokenPayload & JwtTokenMeta) | null = null;
    let error: OddinError | null = null;
    try {
      payload = this.decodeOddinTokenSingle(token);
    } catch (err) {
      this.logger.warn(`Modern token check failure: ${(err as Error).message}`);
      error = err as OddinError;
    }
    if (error) {
      try {
        payload = this.decodeOddinTokenSingle(token, 'oddinKey');
      } catch (err) {
        this.logger.warn(`Legacy token check failure: ${(err as Error).message}`);
      }
    }
    if (!payload) throw error;
    return payload;
  }
  private decodeOddinTokenSingle(token: string, secret?: string): OddinTokenPayload & JwtTokenMeta {
    if (!token) {
      throw new OddinError(OddinProcessResult.InvalidToken);
    }
    try {
      const payload: OddinTokenPayload & JwtTokenMeta = jwt.verify(
        token,
        secret ?? this.config.jwtSecret,
        {
          ignoreExpiration: true,
        },
      );
      const [userId, currencyCode = 'USD'] = payload.userId.split('_');
      return { ...payload, userId, currencyCode };
    } catch (err) {
      this.logger.warn(`Oddin token error: ${(err as Error).message}`);
      throw new OddinError(OddinProcessResult.InvalidToken);
    }
  }

  static convertRpcResponse(response: OddinTxRpcResponse): ProcessOddinTxResult {
    const { transactionId, result, errorMessage } = response;
    const { code, message } =
      OddinResultsMap[result] ?? OddinResultsMap[OddinProcessResult.OtherError];
    const defaultMessage = result !== OddinProcessResult.OK ? 'Unknown Error' : undefined;
    return {
      operatorTransactionId: transactionId,
      errorCode: code,
      errorMessage: errorMessage ?? message ?? defaultMessage,
    };
  }
}
