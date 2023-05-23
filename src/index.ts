import App from '@bsgg/app';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';

Logger.init({
  filename: config.get('log.filename'),
  level: config.get('log.level'),
  console: config.get('log.console'),
  file: config.get('log.file'),
  colorize: config.get('log.colorize'),
});

(async (): Promise<void> => {
  const app = new App();
  await app.init();
  await app.listen(config.get('port'));
})();
