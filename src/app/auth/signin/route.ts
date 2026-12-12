import {getFunctionName} from "convex/server";
import {api} from "../../../../convex/_generated/api";
import {auth} from "@/lib/serverAuth";

const usernameSignIn=getFunctionName(api.auth.signInWithUsernamePassword);

export async function POST(request:Request) {
  const url=new URL(request.url);
  const host=request.headers.get("host")??"";
  const {BOBBY_DEV_CONVEX_URL,BOBBY_CONVEX_PASSWORD,BOBBY_LOCAL_PIN,NEXT_PUBLIC_CONVEX_URL}=process.env;
  const localDevelopment=process.env.NODE_ENV==="development"
    && BOBBY_DEV_CONVEX_URL===NEXT_PUBLIC_CONVEX_URL
    && BOBBY_CONVEX_PASSWORD && BOBBY_LOCAL_PIN
    && (url.hostname==="127.0.0.1"||url.hostname==="localhost")
    && /^(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/.test(host)
    && request.headers.get("origin")===`${url.protocol}//${host}`
    && request.headers.get("sec-fetch-site")==="same-origin"
    && url.searchParams.get("path")==="/api/mutation";
  if(localDevelopment) {
    const envelope=await request.clone().json().catch(()=>null);
    if(envelope?.path===usernameSignIn&&envelope.format==="convex_encoded_json"
      && Array.isArray(envelope.args)&&envelope.args.length===1
      && envelope.args[0]?.username==="bobby"&&envelope.args[0]?.password===BOBBY_LOCAL_PIN){
      const headers=new Headers(request.headers);
      headers.delete("content-length");
      return auth.convexProxyHandler(new Request(request.url,{
        method:"POST",
        headers,
        body:JSON.stringify({...envelope,args:[{username:"bobby",password:BOBBY_CONVEX_PASSWORD}]})
      }));
    }
  }
  return auth.convexProxyHandler(request);
}
