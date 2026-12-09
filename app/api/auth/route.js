import { NextResponse } from 'next/server';
import { login } from '@/server/functions/auth';
import { connectToMongo } from '@/server/DL/connectToMongo';
import { isRateLimited, getClientIp } from '@/utils/rateLimit';

export async function POST(req) {
  // 10 login attempts per IP per 15 minutes
  if (isRateLimited(`login:${getClientIp(req)}`, { windowMs: 15 * 60 * 1000, max: 10 })) {
    return NextResponse.json({ success: false, message: 'Too many attempts. Try again later.' }, { status: 429 });
  }

  await connectToMongo();

  try {
    const { email, password } = await req.json();

    const token = await login(email, password);

    // Set HttpOnly cookie for 60 days (in seconds)
    const res = NextResponse.json({ success: true, message: 'Login successful' });
    res.cookies.set('sessionToken', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 24 * 60 * 60, // 60 days
    });
    return res;
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message || 'Server error' }, { status: 400 });
  }
}
