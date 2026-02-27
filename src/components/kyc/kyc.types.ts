import { KYCRpcCommands } from '@bsgg/components/kyc/kyc.constants';

export interface KYCRpcPayload {
  id: string;
  cmd: KYCRpcCommands;
  data: unknown;
  s;
}

export interface SumsubWebhookBody {
  applicantId: string;
  inspectionId: string;
  correlationId: string;
  externalUserId: string;
  type: string;
  reviewResult: {
    reviewAnswer: string;
  };
  reviewStatus: string;
  createdAtMs: string;
  clientId: string;
}

export interface KYCWebhookResult {
  applicantId: string;
  externalUserId: string;
  kycStatus: 'approved' | 'rejected';
  reviewAnswer: string;
  timestamp: string;
}
