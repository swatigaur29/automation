export const SMS = Object.freeze({
	accountSid: process.env.TWILIO_ACCOUNT_SID,
	authToken: process.env.TWILIO_AUTH_TOKEN,
	baseUrl: process.env.TWILIO_API_URL ?? 'https://api.twilio.com',
});
