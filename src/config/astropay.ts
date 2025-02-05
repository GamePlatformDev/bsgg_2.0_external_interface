import config from '@bsgg/config/env';
import { AstropayConfig } from 'src/components/astropay';

export const astropayConfig: AstropayConfig = {
  ...config.get('astropay'),
  baseUrl: config.get('app.baseUrl'),
};
