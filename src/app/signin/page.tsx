import {redirect} from "next/navigation";
import AccountForm from "@/components/AccountForm";

export default async function SignInPage({searchParams}:{searchParams:Promise<{next?:string}>}) {
  if(!process.env.NEXT_PUBLIC_CONVEX_URL)redirect("/demo");
  const {next}=await searchParams;
  return <AccountForm next={next&&/^\/trip\/[a-z0-9]+$/i.test(next)?next:"/"}/>;
}
