import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/StatusBadge";
export default async function RunsPage() {
  const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser(); if (!user) redirect("/login");
  const { data: runs, error } = await supabase.from("task_runs").select("*, automation_tasks(name)").order("created_at", { ascending:false }).limit(50); if (error) throw new Error(error.message);
  return <div className="grid gap-6"><div><h1 className="text-3xl font-bold">Runs</h1><p className="muted mt-1">Execution history, outputs, and errors.</p></div><div className="grid gap-4">{runs?.length ? runs.map((run)=><article key={run.id} className="card"><div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between"><div><h2 className="font-semibold">{run.automation_tasks?.name || "Task"}</h2><p className="muted">{new Date(run.created_at).toLocaleString()}</p></div><StatusBadge status={run.status} /></div>{run.output ? <pre className="mt-4 max-h-96 whitespace-pre-wrap">{run.output}</pre> : null}{run.error ? <p className="mt-4 text-sm text-rose-700">{run.error}</p> : null}</article>) : <div className="card"><p className="muted">No runs yet.</p></div>}</div></div>;
}
