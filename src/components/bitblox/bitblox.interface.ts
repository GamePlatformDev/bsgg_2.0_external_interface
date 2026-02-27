import { BitbloxCreateTokenInput } from './bitblox.types';

export interface BitbloxInterface {
  createBitbloxToken(data: BitbloxCreateTokenInput): Promise<string>;
}
