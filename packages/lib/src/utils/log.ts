import config from '@config';
import winston, { transports } from 'winston';
import 'winston-daily-rotate-file';

const { format } = winston;

const logFormat = format.combine(
  format.timestamp({ format: 'HH:mm:ss.SSS' }),
  format.printf(
    ({ level, message, timestamp }) => `[${level}] ${timestamp} ${message}`,
  ),
);

const logJsonFormat = winston.format.printf(({ level, message, timestamp }) => {
  return JSON.stringify({
    level: level,
    msg: message,
    ts: timestamp,
  });
});

winston.addColors({
  ERROR: 'red',
  WARN: 'yellow',
  INFO: 'magenta',
  SUCCESS: 'green',
  DEBUG: 'cyan',
});

let logTransports: any = [];

if (config.logging.format === 'json') {
  logTransports = [
    new transports.Console({
      format: winston.format.combine(winston.format.timestamp(), logJsonFormat),
    }),
  ];
}
if (config.logging.format === 'text') {
  logTransports = [
    new transports.Console({
      format: format.combine(format.colorize(), logFormat),
    }),
  ];
}

// File logging with rotation.
if (config.logging.file) {
  logTransports.push(
    new transports.DailyRotateFile({
      filename: '../../logs/%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      maxSize: '10m',
      maxFiles: '7d',
      level: config.logging.level?.toUpperCase() || 'INFO',
      format: config.logging.format === 'json' ? logJsonFormat : logFormat,
    }),
  );
}

const logger = winston.createLogger({
  level: config.logging.level?.toUpperCase() || 'INFO',
  transports: logTransports,
  levels: {
    ERROR: 0,
    WARN: 1,
    INFO: 2,
    SUCCESS: 2,
    DEBUG: 4,
  },
});

export const info = (message: string, metadata?: any) => {
  logger.log('INFO', message);
};

export const success = (message: string, metadata?: any) => {
  logger.log('SUCCESS', message);
};

export const warn = (message: string, metadata?: any) => {
  logger.log('WARN', message);
};

export const debug = (message: string) => {
  logger.log('DEBUG', message);
};

export const error = (err: any, metadata?: Record<string, unknown>) => {
  if (err.stack) {
    logger.log('ERROR', err.stack);
  } else {
    logger.log('ERROR', err.toString());
  }
};
