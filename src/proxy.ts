import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const language = request.headers.get("accept-language")?.match(/\b(ru|en|es)\b/i)?.[1];
  url.pathname = "/" + (language?.toLowerCase() || "en");
  return NextResponse.redirect(url);
}

export const config = { matcher: "/" };
