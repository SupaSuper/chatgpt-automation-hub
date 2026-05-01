import { createAdminClient } from "@/lib/supabase/admin";
import { executeAutomationTask } from "@/lib/automation/openai";
import { deliverOutput } from "@/lib/automation/delivery";
import { nextDateFromCron } from "@/lib/schedule";
import type { AutomationTask, TaskRun } from "@/lib/types";
export async function runDueTasks(limit = 5) {
  const supabase = createAdminClient(); const now = new Date().toISOString();
  const { data: tasks, error } = await supabase.from("automation_tasks").select("*").eq("enabled", true).lte("next_run_at", now).order("next_run_at", { ascending: true }).limit(limit);
  if (error) throw new Error(error.message);
  const results = [];
  for (const task of (tasks || []) as AutomationTask[]) results.push(await runOneTask(task));
  return { checked_at: now, count: results.length, results };
}
async function runOneTask(task: AutomationTask) {
  const supabase = createAdminClient(); const startedAt = new Date().toISOString(); const nextRunAt = nextDateFromCron(task.schedule_cron, task.timezone, new Date());
  const { data: run, error: runError } = await supabase.from("task_runs").insert({ task_id: task.id, user_id: task.user_id, status: "running", started_at: startedAt, logs: [{ at: startedAt, message: "Run started." }] }).select("*").single();
  if (runError) throw new Error(runError.message);
  try {
    const output = await executeAutomationTask(task);
    if (task.approval_required) {
      await supabase.from("approvals").insert({ task_run_id: run.id, user_id: task.user_id, status: "pending", draft_output: output });
      await supabase.from("task_runs").update({ status: "waiting_approval", output, logs: [{ at: startedAt, message: "Run started." }, { at: new Date().toISOString(), message: "Output created and waiting for approval." }] }).eq("id", run.id);
    } else {
      await deliverOutput(task, run as TaskRun, output);
      await supabase.from("task_runs").update({ status: "succeeded", output, finished_at: new Date().toISOString(), logs: [{ at: startedAt, message: "Run started." }, { at: new Date().toISOString(), message: "Output delivered." }] }).eq("id", run.id);
    }
    await supabase.from("automation_tasks").update({ last_run_at: startedAt, next_run_at: nextRunAt }).eq("id", task.id);
    return { task_id: task.id, run_id: run.id, status: task.approval_required ? "waiting_approval" : "succeeded" };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await supabase.from("task_runs").update({ status: "failed", error: message, finished_at: new Date().toISOString(), logs: [{ at: startedAt, message: "Run started." }, { at: new Date().toISOString(), message: `Run failed: ${message}` }] }).eq("id", run.id);
    await supabase.from("automation_tasks").update({ last_run_at: startedAt, next_run_at: nextRunAt }).eq("id", task.id);
    return { task_id: task.id, run_id: run.id, status: "failed", error: message };
  }
}
