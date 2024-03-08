import { RedisComponent } from '@bsgg/components/common/redis';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import {
  InstagramAccount,
  InstagramConfig,
  InstagramOAuth2Input,
  InstagramOAuth2LinkInput,
  InstagramOAuth2Response,
  InstagramSession,
} from '@bsgg/components/instagram/instagram.types';
import { getErrorInterceptor } from '@bsgg/lib/axios';
import Cache from '@bsgg/lib/cache';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance } from 'axios';
import dayjs from 'dayjs';

export class InstagramComponent {
  private readonly config: InstagramConfig;
  private readonly authClient: AxiosInstance;
  private readonly graphClient: AxiosInstance;
  private readonly cache: Cache;
  private readonly logger = new Logger('Instagram');
  constructor(rpc: RpcComponent, redis: RedisComponent, config: InstagramConfig) {
    const { clientId: client_id, clientSecret: client_secret } = config;
    this.config = config;
    this.cache = new Cache(redis.client, { ttl: 3600 });

    this.authClient = axios.create({ baseURL: 'https://api.instagram.com' });
    this.graphClient = axios.create({ baseURL: 'https://graph.instagram.com' });
    const errorInterceptor = getErrorInterceptor(this.logger);
    this.authClient.interceptors.response.use((response) => response, errorInterceptor);
    this.graphClient.interceptors.response.use((response) => response, errorInterceptor);
    this.authClient.interceptors.request.use((config) => {
      config.headers.setContentType('multipart/form-data');
      config.data = { ...config.data, client_id, client_secret };
      return config;
    });

    rpc.registerHandler(RpcCommand.GetInstagramOAuth2Link, async (input) =>
      this.getOAuth2Link(input as InstagramOAuth2LinkInput),
    );
    rpc.registerHandler(RpcCommand.AuthorizeInstagramAccount, async (input) =>
      this.authorizeAccount(input as InstagramOAuth2Input),
    );
    rpc.registerHandler(RpcCommand.UnauthorizeInstagramAccount, async (input) =>
      this.unauthorizeAccount(input as { userId: string }),
    );
  }

  async getOAuth2Link(input: InstagramOAuth2LinkInput) {
    const { userId } = input;
    this.logger.debug(`Getting oAuth2 link for user ${userId}`);
    const { clientId: client_id } = this.config;
    const redirectUrl = `${this.config.platformUrl}${this.config.callbackPath}`;
    const expiresAt = dayjs().add(3600, 's').unix();
    const session: InstagramSession = {
      redirectUrl,
      expiresAt,
      authorized: false,
    };
    await this.cache.set(`INSTAGRAM_SESSION_${userId}`, session);
    const url = this.authClient.getUri({
      url: '/oauth/authorize',
      params: {
        client_id,
        redirect_uri: redirectUrl,
        scope: 'user_profile',
        response_type: 'code',
      },
    });
    this.logger.info(`OAuth2 link for user ${userId} crated`);
    return { url };
  }
  async authorizeAccount(input: InstagramOAuth2Input): Promise<{ account: InstagramAccount }> {
    const { userId, code } = input;
    this.logger.debug(`Authorizing user ${userId}`);
    const session = await this.cache.get<InstagramSession>(`INSTAGRAM_SESSION_${userId}`);
    if (!session) throw new Error('Session not found');
    const { redirectUrl: redirect_uri } = session;
    const { data } = await this.authClient.post<InstagramOAuth2Response>('/oauth/access_token', {
      redirect_uri,
      code,
      grant_type: 'authorization_code',
    });
    this.logger.info(`User ${userId} authorized`);
    session.expiresAt = dayjs().add(3600, 's').unix();
    session.accountId = data.user_id;
    session.authorized = true;
    session.accessToken = data.access_token;
    await this.cache.set(`INSTAGRAM_SESSION_${userId}`, session);
    return { account: await this.getAccount(session) };
  }

  async getAccount(session: InstagramSession): Promise<InstagramAccount> {
    if (!session.authorized) throw new Error('Session is not authorized');
    const { accountId, accessToken: access_token } = session;
    const { data } = await this.graphClient.get<InstagramAccount>(`/${accountId}`, {
      params: { fields: 'id,username', access_token },
    });
    this.logger.info(`Account ${accountId} details received`);
    return data;
  }

  async unauthorizeAccount({ userId }: { userId: string }) {
    await this.cache.del(`INSTAGRAM_SESSION_${userId}`);
    return { success: true };
  }
}
