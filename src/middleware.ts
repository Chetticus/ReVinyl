// src/middleware.ts
import { NextRequest, NextResponse } from 'next/server';

import {
  apiAuthPrefix,
  authRoutes,
  publicRoutes,
  DEFAULT_LOGIN_REDIRECT,
} from './types/route';
import { ERouteTable } from '@/constants/route';
import { verifyJwt } from './lib/jwt';

export async function middleware(req: NextRequest) {
  const { nextUrl } = req;
  const legacyPublicRoutes: Record<string, string> = {
    '/': '/vi',
    '/about': '/vi/about',
    '/contact': '/vi/contact',
    '/topics': '/vi/topics',
    '/faq': '/vi/faq',
  };
  if (legacyPublicRoutes[nextUrl.pathname]) {
    const redirectUrl = nextUrl.clone();
    redirectUrl.pathname = legacyPublicRoutes[nextUrl.pathname];
    return NextResponse.redirect(redirectUrl);
  }
  const isApiAuthRoute = nextUrl.pathname.startsWith(apiAuthPrefix);
  const isArchivePublicRoute =
    /^\/(vi|en)(?:\/(?:archive|exhibitions|recordings(?:\/[^/]+)?|timeline|about|contact|topics(?:\/.*)?|faq))?\/?$/.test(
      nextUrl.pathname
    );
  const isPublicRoute =
    nextUrl.pathname === '/api/recovery' ||
    nextUrl.pathname === '/listening-guide.html' ||
    publicRoutes.includes(nextUrl.pathname) ||
    isArchivePublicRoute;
  const isAuthRoute = authRoutes.includes(nextUrl.pathname);

  const token = req.cookies.get('accessToken')?.value;
  const refreshToken = req.cookies.get('refreshToken')?.value;

  const user = token ? verifyJwt(token) : null;
  const isLoggedIn = !!user || !!refreshToken; // Coi như đã login nếu có refresh token

  // Nếu là route login/register mà đã login → redirect về dashboard
  if (isAuthRoute && isLoggedIn) {
    return NextResponse.redirect(new URL(DEFAULT_LOGIN_REDIRECT, req.url));
  }

  // Nếu không login và route không công khai → redirect đến login
  if (!isLoggedIn && !isPublicRoute && !isApiAuthRoute) {
    const encodedCallbackUrl = encodeURIComponent(
      nextUrl.pathname + nextUrl.search
    );
    return NextResponse.redirect(
      new URL(`${ERouteTable.LOGIN}?callbackUrl=${encodedCallbackUrl}`, req.url)
    );
  }

  // Optional: check role nếu cần phân quyền
  if (user) {
    const path = nextUrl.pathname;
    if (path.startsWith('/admin') && user.role !== 'admin') {
      return NextResponse.redirect(new URL('/', req.url));
    }
  }

  const requestHeaders = new Headers(req.headers);
  const locale = nextUrl.pathname.match(/^\/(vi|en)(?:\/|$)/)?.[1] ?? 'vi';
  requestHeaders.set('x-page-locale', locale);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|images/).*)'],
};
