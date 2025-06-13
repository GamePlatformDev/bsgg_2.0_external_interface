import { convictSourceArray } from '@bsgg/lib/convict';
import convict from 'convict';
import convictValidator from 'convict-format-with-validator';
import * as dotenv from 'dotenv';

dotenv.config();

convict.addFormat(convictValidator.url);
convict.addFormat(convictValidator.ipaddress);
convict.addFormat(convictSourceArray);

const config = convict({
  app: {
    name: {
      doc: 'Name of the service',
      format: String,
      default: 'Betswap-v2-ExternalInterface',
    },
    baseUrl: {
      doc: 'External interface url',
      format: String,
      env: 'BASE_URL',
      default: '',
    },
  },
  env: {
    doc: 'The application environment.',
    format: ['production', 'preproduction', 'development', 'staging', 'test'],
    default: 'development',
    env: 'NODE_ENV',
  },

  port: {
    doc: 'The port to bind.',
    format: 'port',
    default: 8080,
    env: 'PORT',
  },
  sentry: {
    doc: 'Sentry DSN',
    format: String,
    default: '',
    env: 'SENTRY_DSN_ENDPOINT',
  },
  adapter: {
    original: {
      apiKey: {
        doc: 'APi key provided by betswap to original games',
        dormat: 'string',
        default: 'api_key',
        env: 'API_KEY_FOR_ORIGINAL',
      },
    },
  },

  rmq: {
    hostname: {
      doc: 'Rabbit MQ server endpoint',
      format: String,
      default: 'localhost',
      env: 'RABBITMQ_HOST',
    },
    username: {
      doc: 'Rabbit MQ username',
      format: String,
      default: 'rabbitmq',
      env: 'RABBITMQ_USERNAME',
    },
    password: {
      doc: 'Rabbit MQ password',
      format: String,
      default: 'rabbitmq',
      env: 'RABBITMQ_PASSWORD',
    },
    port: {
      doc: 'Rabbit MQ port',
      format: Number,
      default: 5672,
      env: 'RABBITMQ_PORT',
    },
    channelPrefetch: {
      doc: 'RabbitMQ Channel Prefetch',
      format: Number,
      default: 20,
      env: 'RABBITMQ_PREFETCH',
    },
    instantQueue: {
      format: Boolean,
      default: true,
      env: 'RABBITMQ_INSTANT_QUEUE',
    },
    clientId: {
      format: String,
      default: Math.floor(Math.random() * 9999).toString(),
      env: 'RABBITMQ_CLIENT_ID',
    },
    clientSeed: {
      format: String,
      default: Math.floor(Math.random() * 9999).toString(),
      env: 'RABBITMQ_CLIENT_SEED',
    },
  },
  softswiss: {
    baseUrl: {
      format: String,
      default: 'https://casino.int.a8r.games', // staging
      env: 'SOFTSWISS_BASE_URL',
    },
    secretKey: {
      format: String,
      default: '',
      env: 'SOFTSWISS_SECRET_KEY',
    },
    casinoId: {
      format: String,
      env: 'SOFTSWISS_CASINO_ID',
      default: 'betswap-stg', // stg
    },
    cmsToken: {
      format: String,
      default: '',
      env: 'SOFTSWISS_CMS_TOKEN',
    },
  },

  tigerGames: {
    baseUrl: {
      format: String,
      default: '',
      env: 'TIGERGAMES_URL',
    },
    clientApiKey: {
      format: String,
      default: '',
      env: 'TIGERGAMES_CLIENT_API_KEY',
    },
    clientPassword: {
      format: String,
      default: '',
      env: 'TIGERGAMES_CLIENT_PASSWORD',
    },
    clientSecret: {
      format: String,
      default: '',
      env: 'TIGERGAMES_CLIENT_SECRET',
    },
    clientId: {
      format: String,
      default: '',
      env: 'TIGERGAMES_CLIENT_ID',
    },
    username: {
      format: String,
      default: '',
      env: 'TIGERGAMES_USERNAME',
    },
    accessToken: {
      format: String,
      default: '',
      env: 'TIGERGAMES_ACCESS_TOKEN',
    },
    clientUSDId: {
      format: String,
      default: '',
      env: 'TIGERGAMES_CLIENT_USD_ID',
    },
    clientEURId: {
      format: String,
      default: '',
      env: 'TIGERGAMES_CLIENT_EUR_ID',
    },
    clientINRId: {
      format: String,
      default: '',
      env: 'TIGERGAMES_CLIENT_INR_ID',
    },
    clientNGNId: {
      format: String,
      default: '',
      env: 'TIGERGAMES_CLIENT_NGN_ID',
    },
    clientBRLId: {
      format: String,
      default: '',
      env: 'TIGERGAMES_CLIENT_BRL_ID',
    },
    clientPHPId: {
      format: String,
      default: '',
      env: 'TIGERGAMES_CLIENT_PHP_ID',
    },
    clientJPYId: {
      format: String,
      default: '',
      env: 'TIGERGAMES_CLIENT_JPY_ID',
    },
    clientBDTId: {
      format: String,
      default: '',
      env: 'TIGERGAMES_CLIENT_BDT_ID',
    },
  },

  aleaGames: {
    baseUrl: {
      format: String,
      default: '',
      env: 'ALEAGAMES_URL',
    },
    playUrl: {
      format: String,
      default: '',
      env: 'ALEAGAMES_PLAY_URL',
    },
    secretKey: {
      format: String,
      default: '',
      env: 'ALEAGAMES_SECRET_API_KEY',
    },
    casinoId: {
      format: String,
      default: '',
      env: 'ALEAGAMES_CASINO_ID',
    },
    environmentId: {
      format: Number,
      default: 0,
      env: 'ALEAGAMES_ENVIRONMENT_ID',
    },
    bearerToken: {
      format: String,
      default: '',
      env: 'ALEAGAMES_BEARER_TOKEN',
    },
  },

  astroPay: {
    apiKey: {
      doc: 'AstroPay ApiKey',
      format: String,
      default: '',
      env: 'ASTRO_PAY_API_KEY',
    },
    secretKey: {
      doc: 'AstroPay secretKey',
      format: String,
      default: '',
      env: 'ASTRO_PAY_SECRET_KEY',
    },
    baseURL: {
      doc: 'AstroPay baseURL',
      format: String,
      default: 'https://onetouch-api-sandbox.astropay.com',
      env: 'ASTRO_PAY_BASE_URL',
    },
  },
  payaza: {
    apiKey: {
      doc: 'Payaza ApiKey',
      format: String,
      default: '',
      env: 'PAYAZA_API_KEY',
    },
    encodedApiKey: {
      doc: 'Encoded ApiKey',
      format: String,
      default: '',
      env: 'PAYAZA_ENCODED_API_KEY',
    },
    secretKey: {
      doc: 'Payaza secretKey',
      format: String,
      default: '',
      env: 'PAYAZA_SECRET_KEY',
    },
    tenantID: {
      doc: 'Payaza TenantID',
      format: String,
      default: 'test',
      env: 'PAYAZA_TENANT_ID',
    },
    baseURL: {
      doc: 'Payaza baseURL',
      format: String,
      default: 'https://api.payaza.africa',
      env: 'PAYAZA_BASE_URL',
    },
    depositBaseURL: {
      doc: 'Payaza deposit baseURL',
      format: String,
      default: 'https://payaza.africa',
      env: 'PAYAZA_DEPOSIT_BASE_URL',
    },
    accountReference: {
      doc: 'Payaza account reference',
      format: String,
      default: '',
      env: 'PAYAZA_ACCOUNT_REFERENCE',
    },
    ghanaAccountReference: {
      doc: 'Payaza Ghana account reference',
      format: String,
      default: '',
      env: 'PAYAZA_GHANA_ACCOUNT_REFERENCE',
    },
    businessPin: {
      doc: 'Payaza account business pin',
      format: String,
      default: '6321',
      env: 'PAYAZA_ACCOUNT_BUSINESS_PIN',
    },
    ghanaBusinessPin: {
      doc: 'Payaza Ghana account business pin',
      format: String,
      default: '6321',
      env: 'PAYAZA_GHANA_ACCOUNT_BUSINESS_PIN',
    },
  },
  pittboss: {
    apiKey: {
      doc: 'Pittboss ApiKey',
      format: String,
      default: '',
      env: 'PITT_BOSS_API_KEY',
    },
    secretKey: {
      doc: 'Pittboss secretKey',
      format: String,
      default: '',
      env: 'PITT_BOSS_SECRET_KEY',
    },
    baseURL: {
      doc: 'Pittboss baseURL',
      format: String,
      default: 'https://api-sandbox.pittboss.io',
      env: 'PITT_BOSS_BASE_URL',
    },
    payinCallbackUrl: {
      doc: 'Pittboss callback url',
      format: String,
      default: '',
      env: 'PITT_BOSS_PAYIN_CALLBACK_URL',
    },
    payoutCallbackUrl: {
      doc: 'Pittboss payout callback url',
      format: String,
      default: '',
      env: 'PITT_BOSS_PAYOUT_CALLBACK_URL',
    },
  },
  paycos: {
    token: {
      doc: 'Paycos token',
      format: String,
      default: '',
      env: 'PAYCOS_TOKEN',
    },
    phpToken: {
      doc: 'Paycos PHP token',
      format: String,
      default: '',
      env: 'PAYCOS_PHP_TOKEN',
    },
    inrToken: {
      doc: 'Paycos INR token',
      format: String,
      default: '',
      env: 'PAYCOS_INR_TOKEN',
    },
    clpToken: {
      doc: 'Paycos CLP token',
      format: String,
      default: '',
      env: 'PAYCOS_CLP_TOKEN',
    },
    baseURL: {
      doc: 'Paycos baseURL',
      format: String,
      default: 'https://gateway-router.paycos.com',
      env: 'PAYCOS_BASE_URL',
    },
    payinCallbackUrl: {
      doc: 'Paycos callback url',
      format: String,
      default: '',
      env: 'PAYCOS_PAYIN_CALLBACK_URL',
    },
    payoutCallbackUrl: {
      doc: 'Paycos payout callback url',
      format: String,
      default: '',
      env: 'PAYCOS_PAYOUT_CALLBACK_URL',
    },
    baseBalanceURL: {
      doc: 'Paycos base balance url',
      format: String,
      default: 'https://business-api.paycos.com',
      env: 'PAYCOS_BASE_BALANCE_URL',
    },
  },
  betapay: {
    token: {
      doc: 'Betapay token',
      format: String,
      default: '',
      env: 'BETAPAY_TOKEN',
    },
    merchantId: {
      doc: 'Betapay merchant Id',
      format: Number,
      default: '',
      env: 'BETAPAY_MERCHANT_ID',
    },
    terminalId: {
      doc: 'Betapay terminal Id',
      format: Number,
      default: '',
      env: 'BETAPAY_TERMINAL_ID',
    },
    baseURL: {
      doc: 'Betapay baseURL',
      format: String,
      default: 'https://api.betapay.online',
      env: 'BETAPAY_BASE_URL',
    },
  },
  interkassa: {
    apiKey: {
      doc: 'Api Key',
      format: String,
      default: '',
      env: 'INTERKASSA_API_KEY',
    },
    visaMcCheckoutId: {
      doc: 'Visa Mc Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_VISA_MC_CHECKOUT_ID',
    },
    visaMcSecret: {
      doc: 'Visa Mc Secret',
      format: String,
      default: '',
      env: 'INTERKASSA_VISA_MC_SECRET',
    },
    visaMcTrustedCheckoutId: {
      doc: 'Visa Mc Trusted Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_VISA_MC_TRUSTED_CHECKOUT_ID',
    },
    visaMcTrustedSecret: {
      doc: 'Visa Mc Trusted Secret',
      format: String,
      default: '',
      env: 'INTERKASSA_VISA_MC_TRUSTED_SECRET',
    },
    apayGpaySTDCheckoutId: {
      doc: 'APay Gpay STD Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_APAY_GPAY_STD_CHECKOUT_ID',
    },
    apayGpaySTDSecret: {
      doc: 'APay Gpay Secret',
      format: String,
      default: '',
      env: 'INTERKASSA_APAY_GPAY_STD_SECRET',
    },
    impsTrustedCheckoutId: {
      doc: 'Imps Trusted Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_IMPS_TRUSTED_CHECKOUT_ID',
    },
    impsTrustedSecret: {
      doc: 'Imps Trusted Secret',
      format: String,
      default: '',
      env: 'INTERKASSA_IMPS_TRUSTED_SECRET',
    },
    checkoutId: {
      doc: 'Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_CHECKOUT_ID',
    },
    trustedCheckoutId: {
      doc: 'Trusted Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_TRUSTED_CHECKOUT_ID',
    },
    payoutCheckoutId: {
      doc: 'Trusted Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_PAYOUT_CHECKOUT_ID',
    },
    apayGpayCheckoutId: {
      doc: 'Apple Google Pay Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_APAY_GPAY_CHECKOUT_ID',
    },
    apayGpayTrustedCheckoutId: {
      doc: 'Apple Google Pay Trusted Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_APAY_GPAY_TRUSTED_CHECKOUT_ID',
    },
    openBankingCheckoutId: {
      doc: 'Open banking Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_OPENBANKING_CHECKOUT_ID',
    },
    upiCheckoutId: {
      doc: 'Upi Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_UPI_CHECKOUT_ID',
    },
    upiTrustedCheckoutId: {
      doc: 'Upi Trusted Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_UPI_TRUSTED_CHECKOUT_ID',
    },
    bnbCheckoutId: {
      doc: 'BNB Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_BNB_CHECKOUT_ID',
    },
    dogecoinCheckoutId: {
      doc: 'Dogecoin Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_DOGECOIN_CHECKOUT_ID',
    },
    zcashCheckoutId: {
      doc: 'Zcash Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_ZCASH_CHECKOUT_ID',
    },
    usdttrcCheckoutId: {
      doc: 'USDTTRC Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_USDTTRC_CHECKOUT_ID',
    },
    usdttrcSecret: {
      doc: 'USDTTRC Secret',
      format: String,
      default: '',
      env: 'INTERKASSA_USDTTRC_SECRET',
    },
    upiTrustedSecret: {
      doc: 'Upi Trusted Secret',
      format: String,
      default: '',
      env: 'INTERKASSA_UPI_TRUSTED_SECRET',
    },
    blikCheckoutId: {
      doc: 'Blik Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_BLIK_CHECKOUT_ID',
    },
    onlineBankingCheckoutId: {
      doc: 'Online Banking Checkout Id',
      format: String,
      default: '',
      env: 'INTERKASSA_ONLINE_BANKING_CHECKOUT_ID',
    },
    purseId: {
      doc: 'Purse Id',
      format: String,
      default: '',
      env: 'INTERKASSA_PURSE_ID',
    },
    sepaPurseId: {
      doc: 'Purse Id',
      format: String,
      default: '',
      env: 'INTERKASSA_SEPA_PURSE_ID',
    },
    indBankingPurseId: {
      doc: 'IND Purse Id',
      format: String,
      default: '',
      env: 'INTERKASSA_IND_BANKING_PURSE_ID',
    },
    blikPurseId: {
      doc: 'BLIK Purse Id',
      format: String,
      default: '',
      env: 'INTERKASSA_BLIK_PURSE_ID',
    },
    germanyBankingPurseId: {
      doc: 'Germany Purse Id',
      format: String,
      default: '',
      env: 'INTERKASSA_GERMANY_PURSE_ID',
    },
    impsTrustedPurseId: {
      doc: 'Trusted Imps Purse Id',
      format: String,
      default: '',
      env: 'INTERKASSA_TRUSTED_IMPS_PURSE_ID',
    },
    upiTrustedPurseId: {
      doc: 'Trusted UPI Purse Id',
      format: String,
      default: '',
      env: 'INTERKASSA_TRUSTED_UPI_PURSE_ID',
    },
    usdttrcPurseId: {
      doc: 'USDTTRC Purse Id',
      format: String,
      default: '',
      env: 'INTERKASSA_USDTTRC_PURSE_ID',
    },
    userId: {
      doc: 'Secret',
      format: String,
      default: '',
      env: 'INTERKASSA_USER_ID',
    },
    secret: {
      doc: 'Secret',
      format: String,
      default: '',
      env: 'INTERKASSA_UNTRUSTED_SECRET',
    },
    trustedSecret: {
      doc: 'Trusted Secret',
      format: String,
      default: '',
      env: 'INTERKASSA_TRUSTED_SECRET',
    },
    bnbSecret: {
      doc: 'BNB Secret',
      format: String,
      default: '',
      env: 'INTERKASSA_BNB_SECRET',
    },
    dogecoinSecret: {
      doc: 'Dogecoin Secret',
      format: String,
      default: '',
      env: 'INTERKASSA_DOGECOIN_SECRET',
    },
    zcashSecret: {
      doc: 'Zcash Secret',
      format: String,
      default: '',
      env: 'INTERKASSA_ZCASH_SECRET',
    },
    payoutSecret: {
      doc: 'Payout ecret',
      format: String,
      default: '',
      env: 'INTERKASSA_PAYOUT_SECRET',
    },
    apayGpaySecret: {
      doc: 'Apple Google Pay secret',
      format: String,
      default: '',
      env: 'INTERKASSA_APAY_GPAY_SECRET',
    },
    apayGpayTrustedSecret: {
      doc: 'Apple Google Pay Trusted secret',
      format: String,
      default: '',
      env: 'INTERKASSA_APAY_GPAY_TRUSTED_SECRET',
    },
    openBankingSecret: {
      doc: 'Open banking secret',
      format: String,
      default: '',
      env: 'INTERKASSA_OPENBANKING_SECRET',
    },
    upiSecret: {
      doc: 'upi secret',
      format: String,
      default: '',
      env: 'INTERKASSA_UPI_SECRET',
    },
    blikSecret: {
      doc: 'blik secret',
      format: String,
      default: '',
      env: 'INTERKASSA_BLIK_SECRET',
    },
    onlineBankingSecret: {
      doc: 'online banking secret',
      format: String,
      default: '',
      env: 'INTERKASSA_ONLINE_BANKING_SECRET',
    },
    interkassaReturnURL: {
      doc: 'Interkassa Return url',
      format: String,
      default: 'https://api.interkassa.com',
      env: 'INTERKASSA_RETURN_URL',
    },
    baseURL: {
      doc: 'Interkassa baseURL',
      format: String,
      default: 'https://api.interkassa.com',
      env: 'INTERKASSA_BASE_URL',
    },
  },
  mid88: {
    apiKey: {
      doc: 'MID 88 Api Key',
      format: String,
      default: '',
      env: 'MID88_API_KEY',
    },
    secret: {
      doc: 'Secret',
      format: String,
      default: '',
      env: 'MID88_SECRET',
    },
    inrMidId: {
      doc: 'INR Mid Id',
      format: Number,
      default: 1076,
      env: 'MID88_INR_ID',
    },
    bdtMidId: {
      doc: 'BDT Mid Id',
      format: Number,
      default: 1076,
      env: 'MID88_BDT_ID',
    },
    bkashMidId: {
      doc: 'BKASH Mid Id',
      format: Number,
      default: 1426,
      env: 'MID88_BKASH_ID',
    },
    nagadMidId: {
      doc: 'NAGAD Mid Id',
      format: Number,
      default: 1427,
      env: 'MID88_NAGAD_ID',
    },
    rocketMidId: {
      doc: 'ROCKET Mid Id',
      format: Number,
      default: 1428,
      env: 'MID88_NAGAD_ID',
    },
    upiMidId: {
      doc: 'UPI Mid Id',
      format: Number,
      default: 1430,
      env: 'MID88_UPI_ID',
    },
    bankTransferMidId: {
      doc: 'BANK TRANSFER Mid Id',
      format: Number,
      default: 1430,
      env: 'MID88_BANKTRANSFER_ID',
    },
    baseURL: {
      doc: 'MID88 baseURL',
      format: String,
      default: 'https://prod10.88mids.com',
      env: 'MID88_BASE_URL',
    },
    payinCallbackUrl: {
      doc: 'MID88 callback url',
      format: String,
      default: '',
      env: 'MID88_PAYIN_CALLBACK_URL',
    },
    payoutCallbackUrl: {
      doc: 'MID88 payout callback url',
      format: String,
      default: '',
      env: 'MID88_PAYOUT_CALLBACK_URL',
    },
    returnUrl: {
      doc: 'MID88 return url',
      format: String,
      default: '',
      env: 'MID88_RETURN_URL',
    },
  },
  vpay: {
    token: {
      doc: 'VPAY Token',
      format: String,
      default: '',
      env: 'VPAY_TOKEN',
    },
    merchantKey: {
      doc: 'VPAY Merchant Key',
      format: String,
      default: '',
      env: 'VPAY_MERCHANT_KEY',
    },
    baseURL: {
      doc: 'VPAY baseURL',
      format: String,
      default: 'https://backend.vaamozdevelop.xyz',
      env: 'VPAY_BASE_URL',
    },
    payinCallbackUrl: {
      doc: 'VPAY callback url',
      format: String,
      default: '',
      env: 'VPAY_PAYIN_CALLBACK_URL',
    },
    payoutCallbackUrl: {
      doc: 'VPAY payout callback url',
      format: String,
      default: '',
      env: 'VPAY_PAYOUT_CALLBACK_URL',
    },
    returnUrl: {
      doc: 'VPAY return url',
      format: String,
      default: '',
      env: 'VPAY_RETURN_URL',
    },
  },
  mandato: {
    apiUsername: {
      doc: 'Mandato API Username',
      format: String,
      default: '',
      env: 'MANDATO_API_USERNAME',
    },
    apiPassword: {
      doc: 'Mandato API Password',
      format: String,
      default: '',
      env: 'MANDATO_API_PASSWORD',
    },
    baseURL: {
      doc: 'MANDATO baseURL',
      format: String,
      default: 'https://gate.payneteasy.eu',
      env: 'MANDATO_BASE_URL',
    },
    payinCallbackUrl: {
      doc: 'MANDATO callback url',
      format: String,
      default: '',
      env: 'MANDATO_PAYIN_CALLBACK_URL',
    },
    returnUrl: {
      doc: 'MANDATO return url',
      format: String,
      default: '',
      env: 'MANDATO_RETURN_URL',
    },
    endpointId: {
      doc: 'MANDATO endpoint id',
      format: String,
      default: '',
      env: 'MANDATO_ENDPOINT_ID',
    },
    isGroupEndpoint: {
      doc: 'Whether the endpoint ID is a group endpoint ID',
      format: String,
      default: 'true',
      env: 'MANDATO_IS_GROUP_ENDPOINT',
    },
    secretKey: {
      doc: 'MANDATO secret key',
      format: String,
      default: '',
      env: 'MANDATO_SECRET_KEY',
    },
    test: {
      doc: 'MANDATO test',
      format: String,
      default: '',
      env: 'MANDATO_TEST',
    },
  },
  rupeepay: {
    upiMidCode: {
      doc: 'Rupeepay UPI Midcode',
      format: String,
      default: '',
      env: 'RUPEEPAY_MIDCODE',
    },
    upiMidSecret: {
      doc: 'Rupeepay Upi Midsecret',
      format: String,
      default: '',
      env: 'RUPEEPAY_MIDSECRET',
    },
    netbankingMidCode: {
      doc: 'Rupeepay Netbanking Midcode',
      format: String,
      default: '',
      env: 'RUPEEPAY_NETBANKING_MIDCODE',
    },
    netbankingMidSecret: {
      doc: 'Rupeepay Netbanking Midsecret',
      format: String,
      default: '',
      env: 'RUPEEPAY_NETBANKING_MIDSECRET',
    },
    walletMidCode: {
      doc: 'Rupeepay Wallet Midcode',
      format: String,
      default: '',
      env: 'RUPEEPAY_WALLET_MIDCODE',
    },
    walletMidSecret: {
      doc: 'Rupeepay Wallet Midsecret',
      format: String,
      default: '',
      env: 'RUPEEPAY_WALLET_MIDSECRET',
    },
    midcode: {
      doc: 'Rupeepay Midcode',
      format: String,
      default: '',
      env: 'RUPEEPAY_MIDCODE',
    },
    payoutMidcode: {
      doc: 'Rupeepay Payout Midcode',
      format: String,
      default: '',
      env: 'RUPEEPAY_PAYOUT_MIDCODE',
    },
    midsecret: {
      doc: 'Rupeepay Midsecret',
      format: String,
      default: '',
      env: 'RUPEEPAY_MIDSECRET',
    },
    payoutMidsecret: {
      doc: 'Rupeepay Payout Midsecret',
      format: String,
      default: '',
      env: 'RUPEEPAY_PAYOUT_MIDSECRET',
    },
    baseURL: {
      doc: 'Rupeepay baseURL',
      format: String,
      default: 'https://restapi.paygate10.com',
      env: 'RUPEEPAY_BASE_URL',
    },
    pkrBaseURL: {
      doc: 'Rupeepay PKR baseURL',
      format: String,
      default: 'https://restapi.paystep10.com',
      env: 'RUPEEPAY_PKR_BASE_URL',
    },
    testBaseURL: {
      doc: 'Rupeepay test baseURL',
      format: String,
      default: 'https://sandboxwebapi.paygate10.com',
      env: 'RUPEEPAY_TEST_BASE_URL',
    },
    payinCallbackUrl: {
      doc: 'Rupeepay payin callback url',
      format: String,
      default: '',
      env: 'RUPEEPAY_PAYIN_CALLBACK_URL',
    },
    payoutCallbackUrl: {
      doc: 'Rupeepay payout callback url',
      format: String,
      default: '',
      env: 'RUPEEPAY_PAYOUT_CALLBACK_URL',
    },
    returnUrl: {
      doc: 'Rupeepay return url',
      format: String,
      default: '',
      env: 'RUPEEPAY_RETURN_URL',
    },
    sandboxMode: {
      doc: 'Rupeepay sandbox mode',
      format: Boolean,
      default: true,
      env: 'RUPEEPAY_SANDBOX_MODE',
    },
    sid: {
      doc: 'Rupeepay sid',
      format: String,
      default: '',
      env: 'RUPEEPAY_SID',
    },
  },
  contiant: {
    clientId: {
      doc: 'Contiant Client ID',
      format: String,
      default: '',
      env: 'CONTIANT_CLIENT_ID',
    },
    clientSecret: {
      doc: 'Contiant Client Secret',
      format: String,
      default: '',
      env: 'CONTIANT_CLIENT_SECRET',
    },
    baseURL: {
      doc: 'CONTIANT baseURL',
      format: String,
      default: 'https://api.staging.contiant.com',
      env: 'CONTIANT_BASE_URL',
    },
    payinCallbackUrl: {
      doc: 'CONTIANT callback url',
      format: String,
      default: '',
      env: 'CONTIANT_PAYIN_CALLBACK_URL',
    },
    returnUrl: {
      doc: 'CONTIANT return url',
      format: String,
      default: '',
      env: 'CONTIANT_RETURN_URL',
    },
  },
  oddin: {
    ipList: {
      doc: 'Oddin whitelisted urls',
      format: 'source-array',
      children: {
        value: { doc: 'ip address', default: null, format: 'ipaddress' },
      },
      default: '108.128.47.233,3.1.190.49,127.0.0.1',
      env: 'ODDIN_IP_LIST',
    },
    apiKey: {
      doc: 'Oddin API Key header',
      format: String,
      default: 'BetswapApiKey',
      env: 'ODDIN_API_KEY',
    },
    jwtSecret: {
      doc: 'Secret key for oddin.',
      format: String,
      default: 'oddinKey',
      env: 'ODDIN_JWT_SECRET',
    },
    jwtExpire: {
      doc: 'Oddin JWT Expiration in seconds',
      format: Number,
      default: 0,
      env: 'ODDIN_JWT_EXPIRATION',
    },
  },
  redis: {
    host: {
      doc: 'Redis host',
      format: String,
      default: '127.0.0.1',
      env: 'REDIS_HOST',
    },
    port: {
      doc: 'Redis port',
      format: 'port',
      default: 6379,
      env: 'REDIS_PORT',
    },
    password: {
      doc: 'Redis password',
      format: String,
      default: '',
      env: 'REDIS_PASSWORD',
    },
    lazy_connect: {
      doc: 'If set to true, need to connect manually',
      format: Boolean,
      default: true,
      env: 'REDIS_LAZY_CONNECT',
    },
  },
  blockchain: {
    eth: {
      mainnet: {
        doc: 'Ethereum mainnet URL',
        format: String,
        default: 'https://ethereum.publicnode.com',
        env: 'ETH_MAINNET_URL',
      },
      testnet: {
        doc: 'Ethereum testnet URL',
        format: String,
        default: 'https://ethereum-sepolia.blockpi.network/v1/rpc/public',
        env: 'ETH_TESTNET_URL',
      },
    },
    bsc: {
      mainnet: {
        doc: 'Binance mainnet URL',
        format: String,
        default: 'https://bsc-dataseed.binance.org',
        env: 'BSC_MAINNET_URL',
      },
      testnet: {
        doc: 'Binance testnet URL',
        format: String,
        default: 'https://data-seed-prebsc-1-s1.binance.org:8545',
        env: 'BSC_TESTNET_URL',
      },
    },
    trx: {
      mainnet: {
        doc: 'Tron mainnet URL',
        format: String,
        default: 'https://api.trongrid.io',
        env: 'TRX_MAINNET_URL',
      },
      testnet: {
        doc: 'Tron testnet URL',
        format: String,
        default: 'https://api.nileex.io',
        env: 'TRX_TESTNET_URL',
      },
      privateKey: {
        doc: 'Tron private key',
        format: String,
        default: '03F521CD44F5E3F11956C8360A72F1544C39AF6670D37205F5DCF8BC759ECDDE',
        env: 'TRX_PRIVATE_KEY',
      },
    },
  },
  log: {
    level: {
      doc: 'level of logs to show',
      format: ['debug', 'info', 'log', 'warn'],
      default: 'info',
      env: 'LOG_LEVEL',
    },
    console: {
      doc: 'flag to write to console',
      format: Boolean,
      default: true,
      env: 'LOG_CONSOLE',
    },
    file: {
      doc: 'flat to write to file',
      format: Boolean,
      default: true,
      env: 'LOG_FILE',
    },
    colorize: {
      doc: 'flag to colorize logs',
      format: Boolean,
      default: true,
      env: 'LOG_COLORIZE',
    },
  },
  affilka: {
    apiKey: {
      doc: 'Affilka ApiKey',
      format: String,
      default: '',
      env: 'AFFILKA_API_KEY',
    },
    privateKey: {
      doc: 'Affilka secretKey',
      format: String,
      default: '',
      env: 'AFFILKA_PRIVATE_KEY',
    },
    baseURL: {
      doc: 'Affilka baseURL',
      format: String,
      default: 'https://devaff.affilka.net/api/',
      env: 'AFFILKA_BASE_URL',
    },
  },
  bitgo: {
    enterpriseId: {
      doc: 'Bitgo Enterprise ID',
      format: String,
      default: '',
      env: 'BITGO_ENTERPRISE_ID',
    },
    apiKey: {
      doc: 'Bitgo ApiKey',
      format: String,
      default: '',
      env: 'BITGO_API_KEY',
    },
    baseURL: {
      doc: 'Bitgo baseURL',
      format: String,
      default: 'https://localhost:3080',
      env: 'BITGO_BASE_URL',
    },
    depositWallets: {
      doc: 'Bitgo deposit wallets',
      format: String,
      default: '[]',
      env: 'BITGO_DEPOSIT_WALLETS',
    },
    withdrawWallets: {
      doc: 'Bitgo withdraw wallets',
      format: String,
      default: '[]',
      env: 'BITGO_WITHDRAW_WALLETS',
    },
    enabledCoins: {
      doc: 'Bitgo enabled coins per network {network, coins: [{ name, code, decimals, withdraw?, deposit? }]}',
      format: String,
      default: '[]',
      env: 'BITGO_ENABLED_COINS',
    },
    env: {
      doc: 'env to use for bitgo',
      format: ['live', 'test'],
      default: 'live',
      env: 'BITGO_ENV',
    },
    webhook: {
      doc: 'Flag whether to manage webhooks or not',
      format: Boolean,
      default: true,
      env: 'BITGO_WEBHOOK',
    },
  },
  payKassma: {
    apiKey: {
      doc: 'Paykassma ApiKey',
      format: String,
      default: '',
      env: 'PAYKASSMA_API_KEY',
    },
    privateKey: {
      doc: 'Paykassma secretKey',
      format: String,
      default: '',
      env: 'PAYKASSMA_PRIVATE_KEY',
    },
    baseURL: {
      doc: 'Paykassma baseURL',
      format: String,
      default: 'wapet-pay.com',
      env: 'PAYKASSMA_BASE_URL',
    },
  },
  currency: {
    openExchange: {
      baseUrl: {
        doc: 'Open Exchange Base URL',
        default: 'https://openexchangerates.org/api',
        format: String,
        env: 'OPEN_EXCHANGE_URL',
      },
      apiKey: {
        doc: 'Open Exchange Api Key',
        default: '',
        env: 'OPEN_EXCHANGE_API_KEY',
        format: String,
      },
    },
    coinApi: {
      wsUrl: {
        doc: 'Coin Api WS URL',
        format: String,
        default: 'wss://ws.coinapi.io/v1',
        env: 'COIN_API_WS_URL',
      },
      restUrl: {
        doc: 'Coin Api Base URL',
        format: String,
        default: 'https://rest.coinapi.io/v1',
        env: 'COIN_API_REST_URL',
      },
      apiKey: {
        doc: 'Coin Api Api Key',
        format: String,
        default: '',
        env: 'COIN_API_API_KEY',
      },
      realtime: {
        doc: 'Coin Api Realtime On/Off',
        format: Boolean,
        default: false,
        env: 'COIN_API_REALTIME',
      },
    },
  },
  bitbloxApiKey: {
    doc: 'Bitblox API Key',
    format: String,
    default: '',
    env: 'BITBLOX_API_KEY',
  },
  bitbloxSecret: {
    doc: 'Bitblox Secret',
    format: String,
    default: 'r23k1j4gjk21gj3as21jk',
    env: 'BITBLOX_SECRET',
  },

  twitter: {
    clientId: {
      doc: 'Twitter client ID',
      format: String,
      default: '',
      env: 'TWITTER_CLIENT_ID',
    },
    clientSecret: {
      doc: 'Twitter client secret',
      format: String,
      default: '',
      env: 'TWITTER_CLIENT_SECRET',
    },
    brandId: {
      doc: 'Betswap twitter account ID',
      format: String,
      default: '',
      env: 'TWITTER_BRAND_ID',
    },
  },
  instagram: {
    clientId: {
      doc: 'Instagram client ID',
      format: String,
      default: '',
      env: 'INSTAGRAM_CLIENT_ID',
    },
    clientSecret: {
      doc: 'Instagram client secret',
      format: String,
      default: '',
      env: 'INSTAGRAM_CLIENT_SECRET',
    },
    callbackPath: {
      doc: 'Instagram callback path',
      format: String,
      default: '/callbacks/instagram',
      env: 'INSTAGRAM_CALLBACK_PATH',
    },
  },
  affiliateAPI: {
    baseURL: {
      doc: 'AffiliateAPI URL',
      format: String,
      default: '',
      env: 'AFFILIATE_API_URL',
    },
  },
  fingerprint: {
    baseURL: {
      doc: `FingerprintJS API url`,
      format: String,
      default: 'https://eu.api.fpjs.io',
      env: 'FINGERPRINT_API_URL',
    },
    secretKey: {
      doc: `FingerprintJS secret key`,
      format: String,
      default: '',
      env: 'FINGERPRINT_API_SECRET',
    },
  },
  sumsub: {
    baseURL: {
      doc: `SumSub Base URL`,
      format: String,
      default: '',
      env: 'SUM_SUB_BASE_URL',
    },
    levelName: {
      doc: `SumSub Level Name`,
      format: String,
      default: '',
      env: 'SUM_SUB_LEVEL_NAME',
    },
    accessTokenTtlInSecs: {
      doc: `SumSub Access Token TTL`,
      format: Number,
      default: 600,
      env: 'SUM_SUB_ACCESS_TOKEN_TTL',
    },
    secretKey: {
      doc: `SumSub Secret Key`,
      format: String,
      default: '',
      env: 'SUM_SUB_SECRET_KEY',
    },
    webHookSecretKey: {
      doc: `SumSub WebHook Secret Key`,
      format: String,
      default: '',
      env: 'SUM_SUB_WEB_HOOK_SECRET_KEY',
    },
    appToken: {
      doc: `SumSub App Token`,
      format: String,
      default: '',
      env: 'SUM_SUB_APP_TOKEN',
    },
  },
  fastTrack: {
    apiKey: {
      doc: `FastTrack API Key`,
      format: String,
      default: 'tyuuy67868630120$%7979',
      env: 'FAST_TRACK_API_KEY',
    },
  },
  gr8: {
    kafkaHost: {
      doc: `GR8 Kafka Host`,
      format: String,
      default: '',
      env: 'GR8_KAFKA_HOST',
    },
    kafkaSRHost: {
      doc: `GR8 kafka Schema Registry Host`,
      format: String,
      default: '',
      env: 'GR8_KAFKA_SR_HOST',
    },
    kafkaUsername: {
      doc: `GR8 Kafka Username`,
      format: String,
      default: '',
      env: 'GR8_KAFKA_USERNAME',
    },
    kafkaSRUsername: {
      doc: `GR8 kafka Schema Registry Username`,
      format: String,
      default: '',
      env: 'GR8_KAFKA_SR_USERNAME',
    },
    kafkaPassword: {
      doc: `GR8 Kafka Password`,
      format: String,
      default: '',
      env: 'GR8_KAFKA_PASSWORD',
    },
    kafkaSRPassword: {
      doc: `GR8 kafka Schema Registry Password`,
      format: String,
      default: '',
      env: 'GR8_KAFKA_SR_PASSWORD',
    },
    kafkaTopic: {
      doc: `GR8 kafka Topic`,
      format: String,
      default: '',
      env: 'GR8_KAFKA_TOPIC',
    },
    kafkaClientId: {
      doc: `GR8 Kafka Client ID`,
      format: String,
      default: 'cl6',
      env: 'GR8_KAFKA_CLIENT_ID',
    },
    kafkaBroker1: {
      doc: `GR8 Kafka Broker 1`,
      format: String,
      default: 'kip.a2x2a.com:11001',
      env: 'GR8_KAFKA_BROKER_1',
    },
    kafkaBroker2: {
      doc: `GR8 Kafka Broker 2`,
      format: String,
      default: 'kip.a2x2a.com:11002',
      env: 'GR8_KAFKA_BROKER_2',
    },
    kafkaBroker3: {
      doc: `GR8 Kafka Broker 3`,
      format: String,
      default: 'kip.a2x2a.com:11003',
      env: 'GR8_KAFKA_BROKER_3',
    },
    s2sHost: {
      doc: `GR8 S2S Host`,
      format: String,
      default: 'https://apg-s2s.com',
      env: 'GR8_S2S_HOST',
    },
    s2sClientId: {
      doc: `GR8 S2S Client ID`,
      format: String,
      default: 'CL6_Sportsbook_Client',
      env: 'GR8_S2S_CLIENT_ID',
    },
    s2sClientSecret: {
      doc: `GR8 S2S Client Secret`,
      format: String,
      default: '',
      env: 'GR8_S2S_CLIENT_SECRET',
    },
    s2sGrantType: {
      doc: `GR8 S2S Grant Type`,
      format: String,
      default: 'client_credentials',
      env: 'GR8_S2S_GRANT_TYPE',
    },
    s2sOperatorId: {
      doc: `GR8 S2S Operator ID`,
      format: String,
      default: 'CL6',
      env: 'GR8_S2S_OPERATOR_ID',
    },
    s2sBrand: {
      doc: `GR8 S2S Brand`,
      format: String,
      default: '',
      env: 'GR8_S2S_BRAND',
    },
    crmGateway: {
      doc: 'GR8 CRM Public Gateway',
      format: String,
      default: '',
      env: 'GR8_CRM_GATEWAY',
    },
  },
  translations: {
    chatGPTApiKey: {
      doc: `ChatGPT API Key`,
      format: String,
      default: '',
      env: 'CHATGPT_API_KEY',
    },
    chatGPTApiUrl: {
      doc: `ChatGPT API URL`,
      format: String,
      default: '',
      env: 'CHATGPT_API_URL',
    },
  },
});

config.validate({ allowed: 'strict' });

export default config;
