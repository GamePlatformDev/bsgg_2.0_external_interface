import { RpcError } from '@bsgg/components/common/rabbitmq';
import { RedisComponent } from '@bsgg/components/common/redis';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import {
  TwitterAccount,
  TwitterConfig,
  TwitterFollowInput,
  TwitterOAuth2Input,
  TwitterOAuth2LinkInput,
  TwitterSession,
} from '@bsgg/components/twitter/twitter.types';
import Cache from '@bsgg/lib/cache';
import { Logger } from '@bsgg/lib/logger';
import dayjs from 'dayjs';
import { TwitterApi } from 'twitter-api-v2';

export class TwitterComponent {
  private readonly api: TwitterApi;
  private readonly config: TwitterConfig;
  private readonly cache: Cache;
  private readonly logger = new Logger('Twitter');

  private static defaultTTL = 3600;
  constructor(rpc: RpcComponent, redis: RedisComponent, config: TwitterConfig) {
    const { clientId, clientSecret } = config;
    this.config = config;
    this.api = new TwitterApi({ clientId, clientSecret });
    this.cache = new Cache(redis.client, { ttl: TwitterComponent.defaultTTL });

    rpc.registerHandler(RpcCommand.GetTwitterOAuth2Link, async (data: unknown) =>
      this.getOAuth2Link(data as TwitterOAuth2LinkInput),
    );
    rpc.registerHandler(RpcCommand.AuthorizeTwitterAccount, async (data: unknown) =>
      this.authorizeAccount(data as TwitterOAuth2Input),
    );
    rpc.registerHandler(RpcCommand.FollowTwitterBrand, async (data: unknown) =>
      this.followBrand(data as TwitterFollowInput),
    );
  }

  async getOAuth2Link(input: TwitterOAuth2LinkInput): Promise<{ url: string }> {
    const callbackUrl = `${this.config.platformUrl}${input.callbackPath}`;
    const { url, codeVerifier, state } = this.api.generateOAuth2AuthLink(callbackUrl, {
      scope: ['tweet.read', 'users.read', 'follows.write'],
    });
    this.logger.debug(`OAuth2 link generated for ${input.userId}`);
    const expiresAt = dayjs().add(TwitterComponent.defaultTTL, 's').unix();
    const session: TwitterSession = {
      authorized: false,
      codeVerifier,
      state,
      expiresAt,
      callbackUrl,
    };
    await this.cache.set(`TWITTER_SESSION_${input.userId}`, session);
    return { url };
  }

  async authorizeAccount(input: TwitterOAuth2Input) {
    const { userId, code, state } = input;
    const session = await this.cache.get<TwitterSession>(`TWITTER_SESSION_${userId}`);
    this.logger.debug(`Authorizing user ${input.userId}`);
    if (!session) throw new RpcError(`OAuth2 session not found`);
    if (session.state !== state) throw new RpcError(`Session state mismatch`);
    const { codeVerifier, callbackUrl } = session;
    const { accessToken, refreshToken, expiresIn } = await this.api.loginWithOAuth2({
      code,
      codeVerifier,
      redirectUri: callbackUrl,
    });
    this.logger.debug(`User ${input.userId} authorized`);
    const expiresAt = dayjs().add(expiresIn, 's').unix();
    session.authorized = true;
    session.accessToken = accessToken;
    session.refreshToken = refreshToken;
    session.expiresAt = expiresAt;
    const account = await this.getAccount(session.accessToken);
    session.accountId = account.id;
    await this.cache.set(`TWITTER_SESSION_${userId}`, session, expiresIn);
    return account;
  }

  async getAccount(accessToken: string): Promise<TwitterAccount> {
    const client = new TwitterApi(accessToken);
    const { data: profile } = await client.v2.me();
    return {
      id: profile.id,
      name: profile.name,
      username: profile.username,
    };
  }
  async followBrand(input: TwitterFollowInput): Promise<{ success: boolean }> {
    const { userId } = input;
    const session = await this.cache.get<TwitterSession>(`TWITTER_SESSION_${userId}`);
    this.logger.debug(`Handling follow for user ${input.userId}`);
    if (!session) throw new RpcError(`OAuth2 session not found`);
    if (!session.authorized) throw new RpcError(`OAuth2 session not authorized`);
    const client = new TwitterApi(<string>session.accessToken);
    await client.v2.follow(<string>session.accountId, this.config.brandId);
    this.logger.debug(`Follow action from user ${input.userId} handled`);
    return { success: true };
  }
}
