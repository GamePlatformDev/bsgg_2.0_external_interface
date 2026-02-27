export const SoftswissErrorsMap = {
  100: {
    status: 412,
    message: 'Precondition Failed',
  },
  101: {
    status: 403,
    message: 'Failed to validate ip',
  },
  105: {
    status: 400,
    message: 'Bad Request',
  },
  106: {
    status: 400,
    message: 'Bad Request',
  },
  110: {
    status: 403,
    message: 'Forbidden',
  },
  153: {
    message: 'Country is restricted',
    status: 400,
  },
  154: {
    message: 'Currency is restricted',
    status: 400,
  },
  155: {
    message: 'Forbidden to change already set field: Currency',
    status: 400,
  },
  400: {
    status: 400,
    message: 'Bad Request',
  },
  403: {
    status: 403,
    message: 'Forbidden',
  },
  404: {
    status: 404,
    message: 'Not Found',
  },
  500: {
    status: 500,
    message: 'Unknown Error',
  },
  503: {
    status: 503,
    message: 'Service Unavailable',
  },
};
