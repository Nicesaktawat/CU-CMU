"use client";

import Link from "next/link";
import {useRouter} from "next/navigation";
import {useEffect,useState} from "react";
import {useConvexAuth} from "convex/react";
import {useSignInWithUsernamePassword,useSignUpWithUsernamePassword} from "@convex-dev/auth/methods/username-password/react";
import {DEFAULT_MIN_PASSWORD_LENGTH} from "@convex-dev/auth/methods/username-password";
import {ArrowRight,Eye,EyeOff,MapPin} from "lucide-react";
import {api} from "../../convex/_generated/api";

export default function AccountForm({next}:{next:string}) {
  const router=useRouter();
  const {isAuthenticated}=useConvexAuth();
  const {signIn,pending:signingIn}=useSignInWithUsernamePassword(api.auth);
  const {signUp,pending:signingUp}=useSignUpWithUsernamePassword(api.auth);
  const [mode,setMode]=useState<"signin"|"signup">("signin");
  const [passwordVisible,showPassword]=useState(false);
  const [error,setError]=useState("");
  const busy=signingIn||signingUp;
  useEffect(()=>{if(isAuthenticated)router.replace(next);},[isAuthenticated,next,router]);
  return <main className="auth-page">
    <div className="auth-photo"><p><MapPin size={16}/> Chiang Mai, Thailand</p></div>
    <section className="auth-card">
      <div className="brand auth-brand"><strong>TourThai</strong></div>
      <h1>{mode==="signin"?"Sign in":"Create your account"}</h1>
      <form onSubmit={async event=>{
        event.preventDefault();setError("");
        const data=new FormData(event.currentTarget);
        const username=String(data.get("username")??"").trim().toLowerCase();
        const password=String(data.get("password")??"");
        try{
          const result=mode==="signin"?await signIn({username,password}):await signUp({username,password});
          if(result.status==="complete")return;
          const reason=result.userError.error;
          setError(reason==="RATE_LIMITED"?"Too many attempts. Try again shortly.":mode==="signin"?"Check your username and password.":"Couldn’t create that account. Check the username and password, or choose a different username.");
        }catch{setError("Couldn’t connect. Try again shortly.");}
      }}>
        <label htmlFor="account-username">Username</label>
        <input id="account-username" name="username" autoComplete="username" required maxLength={64} disabled={busy}/>
        <label htmlFor="account-password">Password</label>
        <div className="password-row">
          <input id="account-password" name="password" autoComplete={mode==="signin"?"current-password":"new-password"} type={passwordVisible?"text":"password"} disabled={busy} required minLength={mode==="signup"?DEFAULT_MIN_PASSWORD_LENGTH:undefined}/>
          <button type="button" className="icon-btn" onClick={()=>showPassword(!passwordVisible)} aria-label={passwordVisible?"Hide password":"Show password"}>{passwordVisible?<EyeOff size={17}/>:<Eye size={17}/>}</button>
        </div>
        {mode==="signup"&&<small className="subtle">At least {DEFAULT_MIN_PASSWORD_LENGTH} characters</small>}
        {error&&<p className="error-text" role="alert">{error}</p>}
        <button className="dark-button" disabled={busy} type="submit">{busy?"Please wait…":mode==="signin"?"Sign in":"Create account"} {!busy&&<ArrowRight size={16}/>}</button>
      </form>
      <button className="text-button account-switch" onClick={()=>{setError("");setMode(mode==="signin"?"signup":"signin");}}>{mode==="signin"?"Create an account":"Back to sign in"}</button>
      <Link href="/demo" className="demo-entry">Explore the demo</Link>
    </section>
  </main>;
}
