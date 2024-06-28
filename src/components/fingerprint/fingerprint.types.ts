export type FingerprintConfig = {
  baseURL: string;
  secretKey: string;
};

export type VisitorRequestInput = {
  visitorId: string;
  requestId: string;
};

export type GetVisitorsResponse = {
  visitorId: string;
  visits: Visit[];
  lastTimestamp: number;
  paginationKey: string;
};

export type Visit = {
  requestId: string;
  browserDetails: BrowserDetails;
  incognito: boolean;
  ip: string;
  timestamp: number;
  time: string;
  url: string;
  tag: unknown;
  linkedId: string;
  confidence: { score: number };
  visitorFound: boolean;
  firstSeenAt: {
    global: string;
    subscription: string;
  };
  lastSeenAt: {
    global: string;
    subscription: string;
  };
};

type BrowserDetails = {
  browserName: string;
  browserMajorVersion: string;
  browserFullVersion: string;
  os: string;
  osVersion: string;
  device: string;
  userAgent: string;
  botProbability: number;
};
