import {NextResponse,type NextRequest} from "next/server";
import {convexAuthNextjsProxy,nextjsProxyRedirect} from "@/lib/convexAuth";

const sessionProxy=convexAuthNextjsProxy(async (request,{isAuthenticated})=>{
  const authenticated=await isAuthenticated();
  const signInPage=request.nextUrl.pathname==="/signin";
  if(authenticated&&signInPage) return nextjsProxyRedirect(request,"/");
  if(!authenticated&&!signInPage) {
    const destination=request.nextUrl.pathname==="/" ? "/signin" : `/signin?next=${encodeURIComponent(request.nextUrl.pathname)}`;
    return nextjsProxyRedirect(request,destination);
  }
});

export default function proxy(request:NextRequest) {
  if(!process.env.NEXT_PUBLIC_CONVEX_URL)return NextResponse.next();
  return sessionProxy(request);
}

export const config={matcher:["/","/signin","/trip/:path*"]};
