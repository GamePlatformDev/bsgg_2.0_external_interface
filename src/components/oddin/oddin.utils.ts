import { OddinResultsMap } from '@bsgg/components/oddin/oddin.constants';
import { OddinProcessResult } from '@bsgg/components/oddin/oddin.types';

export class OddinError extends Error {
  code: number;
  constructor(error: OddinProcessResult, customMessage?: string) {
    const { code, message } = OddinResultsMap[error];
    const msg = customMessage ?? message ?? 'Unknown Error';
    super(msg);
    this.code = code;
  }
}
