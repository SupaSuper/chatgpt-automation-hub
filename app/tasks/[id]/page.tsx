import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { deleteTask } from "@/app/actions";
import { StatusBadge } from "@/components/StatusBadge";
export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser(); if (!user) redirect("/login");
  const { data: task, error } = await supabase.from("automation_tasks").select("*").eq("id", id).single(); if (error) throw new Error(error.message);
  const { data: runs } = await supabase.from("task_runs").select("*").eq("task_id", id).order("created_at", { ascending:false }).limit(20);
  return <div className="grid gap-6"><div className="card"><div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between"><div><h1 className="text-3xl font-bold">{task.name}</h1><p className="muted mt-2">{task.schedule_cron} · {task.timezone}</p><p className="muted mt-1">Next run: {task.next_run_at ? new Date(task.next_run_at).toLocaleString() : "not scheduled"}</p></div><form action={deleteTask}><input type="hidden" name="id" value={task.id} /><button type="submit" className="button-secondary">Delete</button></form></div><div className="mt-6 grid gap-2"><h2 className="font-semibold">Prompt</h2><pre className="whitespace-pre-wrap">{task.prompt}</pre></div></div><section className="card"><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-bold">Recent runs</h2><Link href="/runs">View all</Link></div><div className="grid gap-3">{runs?.length ? runs.map((run)=><div key={run.id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold">{new Date(run.created_at).toLocaleString()}</p><StatusBadge status={run.status} /></div>{run.output ? <pre className="mt-3 max-h-72 whitespace-pre-wrap">{run.output}</pre> : null}{run.error ? <p className="mt-3 text-sm text-rose-700">{run.error}</p> : null}</div>) : <p className="muted">No runs yet.</p>}</div></section></div>;
}
