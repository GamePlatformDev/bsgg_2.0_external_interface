import dayjs from 'dayjs';
import winston, { LogEntry, Logger as WinstonLogger } from 'winston';

import { LoggerOptions } from './logger.types';

export default class Logger {
  private static level: string;
  private static console: boolean;
  private static colorize: boolean;
  private static file: boolean;

  static default: Logger;

  private readonly instance: WinstonLogger;

  static init(options: LoggerOptions) {
    this.console = options.console ?? true;
    this.file = options.file ?? true;
    this.level = options.level ?? 'log';
    this.colorize = options.colorize ?? true;
    this.default = new Logger();
  }

  get logger() {
    return this.instance;
  }

  constructor(module = '*') {
    this.instance = winston.createLogger({
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.label({ label: module }),
        Logger.colorize ? winston.format.colorize() : winston.format.uncolorize(),
        winston.format.printf((info) => {
          // const timestamp = dayjs(info.timestamp).format('YYYY-MM-DD HH:mm:ss');
          const timestamp = dayjs(info.timestamp as string | number | Date).format(
            'YYYY-MM-DD HH:mm:ss',
          );
          const label = info.label ? ` [${info.label}]` : '';
          return `[${timestamp}] ${info.level}${label} ${info.message}`;
        }),
      ),
      level: Logger.level,
    });

    if (Logger.file) {
      this.logger.add(
        new winston.transports.File({
          filename: `logs/app.log`,
          maxsize: 20 * 1024 * 1024,
          maxFiles: 5,
        }),
      );

      this.logger.add(
        new winston.transports.File({
          filename: `logs/app.error.log`,
          maxsize: 20 * 1024 * 1024,
          maxFiles: 5,
          level: 'error',
        }),
      );
    }

    if (Logger.console) {
      this.logger.add(new winston.transports.Console());
    }
  }

  log(entry: LogEntry) {
    this.logger.log(entry);
  }

  info(message: unknown) {
    this.logger.info(message);
  }

  debug(message: string) {
    this.logger.debug(message);
  }

  warn(message: string) {
    this.logger.warn(message);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  error(message: string, meta?: any) {
    const metaStr = meta ? JSON.stringify(meta, null, 2) : '';
    this.logger.error(`${message}\n${metaStr}`);
  }
}
