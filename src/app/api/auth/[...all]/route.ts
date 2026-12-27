import { NextRequest, NextResponse } from "next/server";



async function handler(request: NextRequest) {
  const convexSiteUrl = process.env.NEXT_PUBLIC_CONVEX_SITE_URL;
  if (!convexSiteUrl) {
    return NextResponse.json({ error: "CONVEX_SITE_URL not configured" }, { status: 500 });
  }

  const url = new URL(request.url);
  const targetUrl = `${convexSiteUrl}${url.pathname}${url.search}`;

  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("accept-encoding"); 

  try {
    const response = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: request.method !== "GET" && request.method !== "HEAD" ? await request.text() : undefined,
    });

    const responseHeaders = new Headers(response.headers);
    responseHeaders.delete("content-encoding");
    responseHeaders.delete("content-length");

    const nextResponse = new NextResponse(response.body, {
      status: response.status,
      headers: responseHeaders,
    });

    const setCookies = response.headers.getSetCookie();
    nextResponse.headers.delete("set-cookie");
    for (const cookie of setCookies) {
      nextResponse.headers.append("set-cookie", cookie);
    }

    return nextResponse;
  } catch {
    return NextResponse.json({ error: "Auth proxy failed" }, { status: 502 });
  }
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const DELETE = handler;
export const PATCH = handler;
