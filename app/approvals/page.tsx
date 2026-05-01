import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { approveRun, rejectRun } from "@/app/actions";
import { StatusBadge } from "@/components/StatusBadge";
export default async function ApprovalsPage() {
  const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser(); if (!user) redirect("/login");
  const { data: approvals, error } = await supabase.from("approvals").select("*, task_runs(id, task_id, created_at, automation_tasks(name))").order("created_at", { ascending:false }).limit(50); if (error) throw new Error(error.message);
  return <div className="grid gap-6"><div><h1 className="text-3xl font-bold">Approvals</h1><p className="muted mt-1">Review generated outputs before delivery.</p></div><div className="grid gap-4">{approvals?.length ? approvals.map((approval)=><article key={approval.id} className="card"><div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between"><div><h2 className="font-semibold">{approval.task_runs?.automation_tasks?.name || "Task output"}</h2><p className="muted">{new Date(approval.created_at).toLocaleString()}</p></div><StatusBadge status={approval.status} /></div><pre className="mt-4 max-h-96 whitespace-pre-wrap">{approval.draft_output}</pre>{approval.status === "pending" ? <div className="mt-4 flex gap-3"><form action={approveRun}><input type="hidden" name="approval_id" value={approval.id} /><button type="submit">Approve and deliver</button></form><form action={rejectRun}><input type="hidden" name="approval_id" value={approval.id} /><button type="submit" className="button-secondary">Reject</button></form></div> : null}</article>) : <div className="card"><p className="muted">No approvals yet.</p></div>}</div></div>;
}
