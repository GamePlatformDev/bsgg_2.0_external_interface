export type Mode = 'mainnet' | 'testnet';

export interface RpcConfig {
  [key: string]: {
    mainnet: string;
    testnet: string;
  };
}
