import {
  AUTHORIZATION_REQUEST_WORKER,
  AUTHORIZATION_RESPONSE_INTERNAL,
  AuthorizationRpcCommands,
} from '@bsgg/components/authorization/authorization.constants';
import {
  ActivateAccountType,
  AffiliateResponse,
  CustodialRegistrationInput,
  PartnerDetails,
} from '@bsgg/components/authorization/authorization.types';
import { IncomingRpcMessage, RabbitmqComponent } from '@bsgg/components/common/rabbitmq';
import config from '@bsgg/config';
import Ip2locationLib from '@bsgg/lib/ip2Location/ip2location';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance } from 'axios';

export default class AuthorizationComponent {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private readonly ip2Location: Ip2locationLib;
  private apiClient: AxiosInstance;

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('Authorization');
    this.ip2Location = new Ip2locationLib();
    this.rabbitmq = rabbitmq;

    // Configuring Axios instance with baseURL
    this.apiClient = axios.create({
      baseURL: config.get('affiliateAPI.baseURL'),
    });

    // Add interceptors or additional headers here
    this.apiClient.interceptors.request.use((config) => {
      //  Authorization header from an environment variable
      // config.headers['Authorization'] = `Bearer ${process.env.AFFILIATE_API_KEY}`;
      return config;
    });
  }

  async init() {
    await this.rabbitmq.setup(AUTHORIZATION_RESPONSE_INTERNAL);
    await this.rabbitmq.consume(AUTHORIZATION_RESPONSE_INTERNAL, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[Authorization]: Response received for ${cmd}`);
    });

    this.logger.info('RPC server is up and running');
  }

  /**
   * The function creates an affiliate partner by registering, authorizing, and installing stag if provided.
   * @param {PartnerDetails} partnerDetails - partnerDetails is an object containing details of a partner, including their
   * user information such as email, password, and stack information.
   * @returns The `createAffiliate` function returns a Promise that resolves to an `AffiliateResponse` object. The
   * `AffiliateResponse` object contains information about the registration status, authorization token (if applicable),
   * and stag installation status for the affiliate partner.
   */
  public async createAffiliate(partnerDetails: PartnerDetails): Promise<AffiliateResponse> {
    try {
      // Step 1: Register the partner
      const registrationResponse = await this.apiClient.post('/api/client/partner', {
        partner_user: partnerDetails,
      });

      this.logger.info('Affiliate partner registered successfully');

      const responseData: AffiliateResponse = {
        registration: {
          verified: registrationResponse.data.verified,
        },
      };

      if (partnerDetails.stack) {
        // Step 2: Authorize the partner (login)
        const authResponse = await this.apiClient.post('/api/client/partner/sign_in', {
          partner_user: {
            email: partnerDetails.email,
            password: partnerDetails.password,
          },
        });

        this.logger.info('Affiliate partner authorized successfully');
        responseData.authorization = {
          token: authResponse.data.token,
        };

        // Step 3: Install stag
        const stagResponse = await this.apiClient.post('/api/client/partner/track_stag', {
          stag: partnerDetails.stack,
        });

        this.logger.info('Stag installed successfully');
        responseData.stagInstallation = {
          status: stagResponse.status === 204 ? 'success' : 'failure',
        };
      }

      return responseData;
    } catch (error) {
      this.logger.error('Error creating affiliate partner:', error);
      throw new Error('Failed to create affiliate partner. Check logs for details.');
    }
  }

  /**
   * This function registers a user with additional information such as country based on IP address and returns a
   * registration string.
   * @param {CustodialRegistrationInput} input - The `register` function takes a parameter `input` of type
   * `CustodialRegistrationInput`. This input likely contains information needed for registering a user, such as their
   * personal details, email, password, etc.
   * @returns The `register` function is returning a Promise that resolves to an object with a property `registration`
   * which is a string.
   */
  public async register(input: CustodialRegistrationInput): Promise<{ registration: string }> {
    const country = this.ip2Location.getCountryFromIp(input.ip);
    try {
      return (await this.rabbitmq.rpc(
        AUTHORIZATION_REQUEST_WORKER,
        {
          cmd: AuthorizationRpcCommands.Register,
          data: {
            ...input,
            country,
          },
        },
        AUTHORIZATION_RESPONSE_INTERNAL.queue,
      )) as { registration: string };
    } catch (e) {
      throw new Error((e as Error).message);
    }
  }

  /**
   * This TypeScript function activates an account by sending a request to a RabbitMQ worker with activation code, IP
   * address, and country information.
   * @param {string} code - The `code` parameter is a string that represents the activation code for the account that needs
   * to be activated.
   * @param {string} ip - The `ip` parameter in the `activateAccount` function is a string that represents the IP address
   * of the user who is trying to activate their account.
   * @returns The `activateAccount` function is returning a Promise of type `ActivateAccountType`.
   */
  public async activateAccount(code: string, ip: string): Promise<ActivateAccountType> {
    try {
      const country = this.ip2Location.getCountryFromIp(ip);
      return (await this.rabbitmq.rpc(
        AUTHORIZATION_REQUEST_WORKER,
        {
          cmd: AuthorizationRpcCommands.ActivateAccount,
          data: {
            code,
            ip,
            country,
          },
        },
        AUTHORIZATION_RESPONSE_INTERNAL.queue,
      )) as ActivateAccountType;
    } catch (e) {
      throw new Error((e as Error).message);
    }
  }
}
