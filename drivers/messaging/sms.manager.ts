import { BaseManager } from '#drivers/common/manager.js';
import { SMS_DRIVER_REGISTRY } from '../drivers.config';
import type { SmsAdapter } from './message.adapter';

export class SmsManager extends BaseManager<SmsAdapter> {
	constructor() {
		super(SMS_DRIVER_REGISTRY, { cache: true });
	}
}

const smsManagerInstance = new SmsManager();

export function smsManager(): SmsManager {
	return smsManagerInstance;
}
