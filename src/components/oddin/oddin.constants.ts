// Used for exception cases (e.g. BSGG -> USD)
import { OddinProcessResult } from '@bsgg/components/oddin/oddin.types';

export const OddinCurrencyMapping: { [key: string]: string } = {
  BSGG: 'USD',
  BRL: 'USD',
  BSGD: 'USD',
};

export const OddinResultsMap: { [key: string]: { message?: string; code: number } } = {
  [OddinProcessResult.OK]: {
    code: 0,
  },
  [OddinProcessResult.InvalidToken]: {
    code: 1,
    message: 'Authentication token is invalid',
  },
  [OddinProcessResult.UserAccountError]: {
    code: 2,
    message: 'User account is locked or inactive',
  },
  [OddinProcessResult.InvalidCurrency]: {
    code: 3,
    message: 'Request users invalid currency code',
  },
  [OddinProcessResult.InsufficientFunds]: {
    code: 4,
    message: 'User does not have enough funds',
  },
  [OddinProcessResult.AlreadyProcessed]: {
    code: 5,
    message: 'Transaction ID was already processed',
  },
  [OddinProcessResult.OriginalTransactionNotFound]: {
    code: 6,
    message: 'Credit operation tried without previous debit transaction ID',
  },
  [OddinProcessResult.LimitExceeded]: {
    code: 7,
    message: 'User is over their betting limit',
  },
  [OddinProcessResult.CustomerError]: {
    code: 8,
    // can provide our own message
  },
  [OddinProcessResult.InvalidArguments]: {
    code: 9,
    message: 'Invalid arguments',
  },
  [OddinProcessResult.OtherError]: {
    code: -1,
    message: 'Internal Error',
  },
};
