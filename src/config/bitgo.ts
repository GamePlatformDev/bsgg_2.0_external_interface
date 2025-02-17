import { BitgoConfig, BitgoWallet } from '@bsgg/components/bitgo/bitgo.types';
import config from '@bsgg/config/env';

function parseJsonConfig<T>(key: string, value: string): T[] {
  try {
    return JSON.parse(value) as T[];
  } catch (err) {
    console.warn(`Failed to read ${key} JSON. Using default.`);
    return [];
  }
}

type RawWallet = {
  COIN: string;
  WALLET_ID: string;
  WALLET_PASSPHRASE: string;
  NETWORK: string;
  LEGACY?: boolean;
};
function parseWallet(raw: RawWallet): BitgoWallet {
  return {
    id: raw.WALLET_ID,
    coin: raw.COIN,
    network: raw.NETWORK,
    passphrase: raw.WALLET_PASSPHRASE,
    legacy: raw.LEGACY ?? false,
  };
}

type RawNetworkCoins = {
  network: string;
  coins: RawCoinConfig[];
};

type RawCoinConfig = {
  name: string;
  code: string;
  decimals: number;
  withdraw?: boolean;
  deposit?: boolean;
};

const depositWallets = parseJsonConfig<RawWallet>(
  'bitgo.depositWallets',
  config.get('bitgo.depositWallets'),
).map(parseWallet);

const withdrawWallets = parseJsonConfig<RawWallet>(
  'bitgo.withdrawWallets',
  config.get('bitgo.withdrawWallets'),
).map(parseWallet);

console.log('config:', config.get('bitgo.enabledCoins'));

const enabledCoins = parseJsonConfig<RawNetworkCoins>(
  'bitgo.enabledCoins',
  config.get('bitgo.enabledCoins'),
).map(({ network, coins }) => ({
  network,
  coins: coins.map(({ code, ...rest }) => ({ ...rest, id: code })),
}));

export const bitgoConfig: BitgoConfig = {
  enterpriseId: config.get('bitgo.enterpriseId'),
  apiKey: config.get('bitgo.apiKey'),
  bitgoUrl: config.get('bitgo.baseURL'),
  depositWallets,
  withdrawWallets,
  enabledCoins,
  betswapUrl: config.get('app.baseUrl'),
  env: config.get('bitgo.env') as 'live' | 'test',
  webhook: config.get('bitgo.webhook'),
};
