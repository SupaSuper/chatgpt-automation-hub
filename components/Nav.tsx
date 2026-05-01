import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
export async function Nav() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4"><Link href="/" className="text-lg font-bold no-underline">Automation Hub</Link><nav className="flex items-center gap-4 text-sm">{user ? <><Link href="/tasks">Tasks</Link><Link href="/runs">Runs</Link><Link href="/approvals">Approvals</Link><Link href="/logout">Log out</Link></> : <><Link href="/login">Log in</Link><Link href="/signup" className="button no-underline">Sign up</Link></>}</nav></div></header>;
}
