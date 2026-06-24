// SMS sending. Uses Kavenegar if KAVENEGAR_API_KEY is set; otherwise "dev mode":
// the OTP is not really sent — it's returned to the caller/logged so you can test.

const KEY = process.env.KAVENEGAR_API_KEY;
const SENDER = process.env.KAVENEGAR_SENDER || '';        // optional line number
const TEMPLATE = process.env.KAVENEGAR_OTP_TEMPLATE || ''; // optional verify template

export const SMS_DEV_MODE = !KEY;

/**
 * Send an OTP code to a phone number.
 * Returns { devMode: boolean }. In dev mode the code is NOT sent over SMS.
 */
export async function sendOtp(phone, code) {
  if (SMS_DEV_MODE) {
    console.log(`📲 [DEV MODE] OTP for ${phone} is: ${code}  (set KAVENEGAR_API_KEY to send real SMS)`);
    return { devMode: true };
  }

  // Kavenegar has two options. If you set up a verify template, use the OTP-friendly
  // "verify/lookup" endpoint (recommended in Iran — bypasses some filtering).
  try {
    if (TEMPLATE) {
      const url = `https://api.kavenegar.com/v1/${KEY}/verify/lookup.json`
        + `?receptor=${encodeURIComponent(phone)}`
        + `&token=${encodeURIComponent(code)}`
        + `&template=${encodeURIComponent(TEMPLATE)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data?.return?.status !== 200) {
        throw new Error(`Kavenegar verify failed: ${JSON.stringify(data?.return)}`);
      }
    } else {
      // Plain SMS send
      const text = `کد ورود شما به خانه امید ایران: ${code}`;
      const url = `https://api.kavenegar.com/v1/${KEY}/sms/send.json`
        + `?receptor=${encodeURIComponent(phone)}`
        + `&message=${encodeURIComponent(text)}`
        + (SENDER ? `&sender=${encodeURIComponent(SENDER)}` : '');
      const res = await fetch(url);
      const data = await res.json();
      if (data?.return?.status !== 200) {
        throw new Error(`Kavenegar send failed: ${JSON.stringify(data?.return)}`);
      }
    }
    return { devMode: false };
  } catch (err) {
    console.error('SMS error:', err.message);
    throw err;
  }
}
