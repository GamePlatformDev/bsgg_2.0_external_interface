import { BetswapComponent, CasinoAction } from '@bsgg/components/betswap';
import { CasinoActionType, CasinoRequest } from '@bsgg/components/betswap/betswap.types';
import { RpcError } from '@bsgg/components/common/rabbitmq';
import Cache from '@bsgg/lib/cache';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosError, AxiosInstance } from 'axios';
import { camelCase, isNil, mapKeys } from 'lodash';
import qs from 'qs';
import { v4 as uuidv4 } from 'uuid';

import { RedisComponent } from '../common/redis';
import { RpcCommand, RpcComponent } from '../common/rpc';
// import { CreateCasinoSessionInput, CreateCasinoSessionResponse } from '../softswiss';
import {
  // TigerGamesComponentConfig,
  AleaGamesComponentInterface,
  // TigerGamesErrorBody,
} from './aleagames.types';

export class AleaGamesComponent implements AleaGamesComponentInterface {
  private readonly logger: Logger;
  private readonly secretKey: string;
  private readonly casinoId: string;
  private readonly betswap: BetswapComponent;
  private readonly aleaGamesClient: AxiosInstance;
  private readonly cache: Cache;
  private readonly config: any;

  private cmsCache: { version: number | null; exp: number } = { version: null, exp: 0 };

  private static defaultTTL = 600;
  constructor(config: any, betswap: BetswapComponent, rpc: RpcComponent, redis: RedisComponent) {
    this.logger = new Logger('AleaGamesAdapter');
    this.betswap = betswap;

    this.logger.info('AleaGamesComponent created');

    this.secretKey = config.secretKey;
    this.casinoId = config.casinoId;

    this.config = config;

    this.aleaGamesClient = axios.create({
      baseURL: config.baseUrl,
    });

    this.cache = new Cache(redis.client, { ttl: AleaGamesComponent.defaultTTL });
  }
}
