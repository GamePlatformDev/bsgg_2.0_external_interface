import { SumsubWebhookBody } from './kyc.types';

export interface KYCInterface {
  /**
   * Initializes the KYC component, setting up RabbitMQ consumers and other necessary configurations.
   */
  init(): Promise<void>;

  /**
   * Handles incoming webhooks from the KYC service provider (e.g., Sumsub).
   * @param webhookBody The body of the webhook request.
   * @returns A promise that resolves to the result of processing the webhook.
   */
  handleWebhook(webhookBody: SumsubWebhookBody): Promise<unknown>;
}
