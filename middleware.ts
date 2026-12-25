import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  // Only signed-in areas need a session check; public pages skip the call to the auth service.
  const needsSession = ['/account', '/post', '/edit', '/messages', '/saved', '/admin'].some((p) => path === p || path.startsWith(`${p}/`));
  return needsSession ? updateSession(request) : NextResponse.next();
}

export const config = { matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'] };
