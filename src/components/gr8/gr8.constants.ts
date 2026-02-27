import { GR8ProcessResult } from '@bsgg/components/gr8/gr8.types';

export const GR8ResultsMap: { [key: string]: { message?: string; code: string } } = {
  [GR8ProcessResult.OK]: {
    code: 'ok',
  },
  [GR8ProcessResult.UserAccountError]: {
    code: 'decline.player.blocked',
    message: 'User account is locked or inactive',
  },
  [GR8ProcessResult.InvalidCurrency]: {
    code: 'decline.invalid.currency',
    message: 'Request users invalid currency code',
  },
  [GR8ProcessResult.InsufficientFunds]: {
    code: 'decline.lowbalance',
    message: 'User does not have enough funds',
  },
  [GR8ProcessResult.OriginalTransactionNotFound]: {
    code: 'decline.rollback.nobetfound',
    message: 'Credit operation tried without previous transaction ID',
  },
  [GR8ProcessResult.TransactionNotFound]: {
    code: 'decline.rollback.nobetfound',
    message: 'Transaction not found',
  },
  [GR8ProcessResult.LimitExceeded]: {
    code: 'limit.exceeded',
    message: 'User is over their betting limit',
  },
  [GR8ProcessResult.OtherError]: {
    code: 'error.general',
    message: 'Unknown error has occurred',
  },
  [GR8ProcessResult.RequestInvalid]: {
    code: 'error.request.invalid',
    message: 'Ivalid Request(freebet was not found)',
  },
};
