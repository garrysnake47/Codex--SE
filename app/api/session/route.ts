import { NextRequest, NextResponse } from "next/server";
import { clearSession, createSession, getToken, SESSION_COOKIE } from "@/lib/session-store";

export async function GET(request: NextRequest) {
  const id = request.cookies.get(SESSION_COOKIE)?.value;
  return NextResponse.json({ connected: Boolean(getToken(id)) });
}

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json();
    if (typeof token !== "string" || token.trim().length < 20) {
      return NextResponse.json({ error: "Enter a valid Upstox access token." }, { status: 400 });
    }
    // Validate against a read-only Market Quote endpoint. Analytics Tokens can
    // access market data without a whitelisted static IP, while /user/profile
    // requires one for Analytics Tokens.
    const validationInstrument = encodeURIComponent("NSE_INDEX|Nifty 50");
    const validation = await fetch(`https://api.upstox.com/v2/market-quote/quotes?instrument_key=${validationInstrument}`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token.trim()}` },
      cache: "no-store",
    });
    if (!validation.ok) {
      return NextResponse.json({ error: validation.status === 401 ? "Upstox rejected this token. Copy the complete token again and make sure it has not been revoked." : "Upstox could not validate this token against its market-data API. Please try again." }, { status: validation.status === 401 ? 401 : 502 });
    }
    const id = createSession(token.trim());
    const response = NextResponse.json({ connected: true });
    response.cookies.set(SESSION_COOKIE, id, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/" });
    return response;
  } catch {
    return NextResponse.json({ error: "Could not connect to Upstox. Check your connection and try again." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  clearSession(request.cookies.get(SESSION_COOKIE)?.value);
  const response = NextResponse.json({ connected: false });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
