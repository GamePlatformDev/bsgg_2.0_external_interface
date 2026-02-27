export enum FeedEvent {
  BetPlaced = 'BET_PLACED',
  BetMatched = 'BET_MATCHED',
  BetSettled = 'BET_SETTLED',

  ThreadCreated = 'THREAD_CREATED',
  ThreadStatus = 'THREAD_STATUS',
  ThreadMessage = 'THREAD_MESSAGE',
  ThreadMessagesRead = 'THREAD_MESSAGES_READ',
  ThreadMessageUpdated = 'THREAD_MESSAGE_UPDATED',
  ThreadBulkMessageRead = 'THREAD_BULK_MESSAGE_READ',

  WithdrawalCreated = 'WITHDRAWAL_CREATED',

  SettingsUpdated = 'SETTINGS_UPDATED',

  BitgoCallback = 'BitgoCallback',

  CurrencyRate = 'CurrencyRate',
}

export type FeedEventHandler = (data: unknown) => Promise<void>;

export type FeedMessagePayload = {
  id: string;
  type: FeedEvent;
  data: { [key: string]: unknown };
  origin: string;
};
