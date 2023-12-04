export interface ConnectionOptions {
  port: number;
  hostname: string;
  username: string;
  password: string;
  automaticRecoveryEnabled?: boolean;
  heartbeat?: number;
  locale?: string;
  networkRecoveryInterval?: number;
}

export interface ChannelOptions {
  prefetch?: number;
}

export interface SetupOptions {
  exchange?: string;
  queue?: string;
  routingKey?: string;
  exclusive?: boolean;
  type?: string;
}

export interface ConsumeOptions {
  queue: string;
  consumerTag: string;
}

export type ConsumeHandler = (message: IncomingMessage) => Promise<void | boolean | null>;

export interface SendOptions {
  replyTo?: string;
}

export interface OutcomingMessage {
  id?: string;
  cmd?: string;
  type?: string;
  [key: string]: unknown;
}

export interface IncomingMessage {
  exchange?: string;
  replyTo?: string;
  routingKey?: string;
  payload: MessagePayload;
  correlationId?: object;
}

export interface IncomingFeedMessage extends IncomingMessage {
  payload: FeedMessagePayload;
}

export interface IncomingRpcMessage extends IncomingMessage {
  payload: RpcMessagePayload;
}

export interface MessagePayload {
  id: string;
  data: {
    error?: unknown;
    details?: RpcErrorDetails;
    [key: string]: unknown;
  };
}

export interface FeedMessagePayload extends MessagePayload {
  type: string;
}

export interface RpcMessagePayload extends MessagePayload {
  cmd: string;
}

export interface ExpectItem {
  resolver: (value: unknown) => void;
  rejector: (value: unknown) => void;
  promise: Promise<unknown>;
  query: object;
}

export interface ExpectOptions {
  timeout?: number;
}

export type MockConsumeHandler = (
  message: unknown,
) => Promise<void | boolean | null> | void | boolean | null;

export type RpcErrorDetails = {
  code: number;
  message: string;
  description: string;
  balance?: number;
};

export class RpcError extends Error {
  details: RpcErrorDetails | null;

  constructor(message: string, details?: RpcErrorDetails) {
    super(message);
    this.details = details ?? null;
  }
}
