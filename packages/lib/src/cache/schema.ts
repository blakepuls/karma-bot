import { Schema } from './builder';

export const countStateSchema = new Schema({
  dataType: 'json',
  ttl: 1000,
  data: {
    lastUserId: 'string',
    count: {
      type: 'number',
      default: 0,
    },
  },
});

export const vipRequestSchema = new Schema({
  dataType: 'json',
  ttl: 60,
  data: {
    targetId: 'string',
    vipUntil: 'number',
  },
});

export const testState = new Schema({
  dataType: 'json',
  ttl: 1000,
  data: {
    test: 'string',
  },
});
