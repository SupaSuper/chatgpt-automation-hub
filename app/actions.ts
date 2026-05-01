"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { nextDateFromCron } from "@/lib/schedule";
import { deliverOutput } from "@/lib/automation/delivery";
import type { AutomationTask, TaskRun } from "@/lib/types";
function stringValue(formData: FormData, key: string, fallback = "") { const value = formData.get(key); return typeof value === "string" ? value.trim() : fallback; }
export async function login(formData: FormData) { const supabase = await createClient(); const { error } = await supabase.auth.signInWithPassword({ email: stringValue(formData,"email"), password: stringValue(formData,"password") }); if (error) throw new Error(error.message); redirect("/tasks"); }
export async function signup(formData: FormData) { const supabase = await createClient(); const { error } = await supabase.auth.signUp({ email: stringValue(formData,"email"), password: stringValue(formData,"password") }); if (error) throw new Error(error.message); redirect("/tasks"); }
const taskSchema = z.object({ name:z.string().min(2).max(120), prompt:z.string().min(10).max(12000), schedule_cron:z.string().min(5).max(120), timezone:z.string().min(2).max(80).default("America/Chicago"), output_type:z.enum(["dashboard","webhook","email_resend"]), webhook_url:z.string().optional(), email_to:z.string().optional(), email_subject:z.string().optional() });
export async function createTask(formData: FormData) {
  const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser(); if (!user) redirect("/login");
  const parsed = taskSchema.parse({ name:stringValue(formData,"name"), prompt:stringValue(formData,"prompt"), schedule_cron:stringValue(formData,"schedule_cron"), timezone:stringValue(formData,"timezone","America/Chicago"), output_type:stringValue(formData,"output_type","dashboard"), webhook_url:stringValue(formData,"webhook_url"), email_to:stringValue(formData,"email_to"), email_subject:stringValue(formData,"email_subject") });
  const toolsAllowed = formData.get("tool_web_search") === "on" ? ["web_search"] : [];
  const outputDestination = parsed.output_type === "webhook" ? { type:"webhook", url:parsed.webhook_url } : parsed.output_type === "email_resend" ? { type:"email_resend", to:parsed.email_to, subject:parsed.email_subject || parsed.name } : { type:"dashboard" };
  const { error } = await supabase.from("automation_tasks").insert({ user_id:user.id, name:parsed.name, prompt:parsed.prompt, schedule_cron:parsed.schedule_cron, timezone:parsed.timezone, tools_allowed:toolsAllowed, output_destination:outputDestination, approval_required:formData.get("approval_required") === "on", enabled:true, next_run_at:nextDateFromCron(parsed.schedule_cron, parsed.timezone) });
  if (error) throw new Error(error.message); revalidatePath("/tasks"); redirect("/tasks");
}
export async function toggleTask(formData: FormData) { const supabase = await createClient(); const { error } = await supabase.from("automation_tasks").update({ enabled:stringValue(formData,"enabled") === "true" }).eq("id", stringValue(formData,"id")); if (error) throw new Error(error.message); revalidatePath("/tasks"); }
export async function deleteTask(formData: FormData) { const supabase = await createClient(); const { error } = await supabase.from("automation_tasks").delete().eq("id", stringValue(formData,"id")); if (error) throw new Error(error.message); revalidatePath("/tasks"); redirect("/tasks"); }
export async function approveRun(formData: FormData) {
  const supabase = await createClient(); const id = stringValue(formData,"approval_id");
  const { data: approval, error: approvalError } = await supabase.from("approvals").select("*").eq("id", id).single(); if (approvalError) throw new Error(approvalError.message); if (!approval || approval.status !== "pending") throw new Error("Approval is not pending.");
  const { data: run, error: runError } = await supabase.from("task_runs").select("*").eq("id", approval.task_run_id).single(); if (runError) throw new Error(runError.message);
  const { data: task, error: taskError } = await supabase.from("automation_tasks").select("*").eq("id", run.task_id).single(); if (taskError) throw new Error(taskError.message);
  await deliverOutput(task as AutomationTask, run as TaskRun, approval.draft_output || run.output || "");
  await supabase.from("approvals").update({ status:"approved", approved_at:new Date().toISOString() }).eq("id", id);
  await supabase.from("task_runs").update({ status:"succeeded", finished_at:new Date().toISOString() }).eq("id", run.id);
  revalidatePath("/approvals"); revalidatePath("/runs");
}
export async function rejectRun(formData: FormData) { const supabase = await createClient(); const id = stringValue(formData,"approval_id"); const { data: approval, error } = await supabase.from("approvals").select("*").eq("id", id).single(); if (error) throw new Error(error.message); await supabase.from("approvals").update({ status:"rejected", rejected_at:new Date().toISOString() }).eq("id", id); await supabase.from("task_runs").update({ status:"failed", error:"Rejected by user", finished_at:new Date().toISOString() }).eq("id", approval.task_run_id); revalidatePath("/approvals"); revalidatePath("/runs"); }
