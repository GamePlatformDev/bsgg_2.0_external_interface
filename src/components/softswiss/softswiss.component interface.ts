import { SoftswissError, SoftswissRequest, SoftswissResponse } from './softswiss.types';

export interface SoftswissComponentInterface {
  processPlay(request: SoftswissRequest): Promise<SoftswissResponse | SoftswissError>;
  checkSignature(payload: Buffer, signature: string): boolean;
}
