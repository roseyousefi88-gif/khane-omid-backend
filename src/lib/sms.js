// Sends OTP via api.ir's SmsOTP web service.
// Docs: POST https://s.api.ir/api/sw1/SmsOTP
//   headers: Authorization: Bearer <APIIR_TOKEN>, Content-Type: application/json
//   body:    { code: "123456", mobile: "0912...", template: 1 }
//   success looks like: { data: true, success: true, code: 0, message: null }
//
// If APIIR_TOKEN is not set, we run in DEV MODE: no real SMS is sent and the
// code is returned to the caller so the whole flow is testable.

const TOKEN = process.env.APIIR_TOKEN;
const TEMPLATE = process.env.APIIR_TEMPLATE ? Number(process.env.APIIR_TEMPLATE) : 1; // 1 = «کد ورود»
const URL = 'https://s.api.ir/api/sw1/SmsOTP';

export const SMS_DEV_MODE = !TOKEN;

export async function sendOtp(mobile, code) {
  if (SMS_DEV_MODE) {
    console.log(`📲 [DEV MODE] OTP for ${mobile} is: ${code}  (set APIIR_TOKEN for real SMS)`);
    return { devMode: true };
  }

  let res, data;
  try {
    res = await fetch(URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TOKEN}`,
      },
      body: JSON.stringify({ code: String(code), mobile, template: TEMPLATE }),
    });
    data = await res.json();
  } catch (err) {
    console.error('api.ir network error:', err.message);
    throw new Error('sms_network_error');
  }

  // api.ir returns success:true on a real send. data:true alone isn't enough.
  if (!data || data.success !== true) {
    console.error('api.ir send failed:', JSON.stringify(data));
    throw new Error('sms_send_failed');
  }
  return { devMode: false };
}
