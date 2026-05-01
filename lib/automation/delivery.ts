import type { AutomationTask, TaskRun, OutputDestination } from "@/lib/types";
import { createAdminClient } from "@/lib/supabase/admin";
export async function deliverOutput(task: AutomationTask, run: TaskRun, output: string) {
  const destination = (task.output_destination || { type: "dashboard" }) as OutputDestination;
  try {
    if (destination.type === "dashboard") { await logDelivery(run, "dashboard", "succeeded", { message: "Output stored in dashboard." }); return; }
    if (destination.type === "webhook") {
      if (!destination.url) throw new Error("Webhook destination is missing url.");
      const response = await fetch(destination.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ task: { id: task.id, name: task.name }, run: { id: run.id, created_at: run.created_at }, output }) });
      if (!response.ok) throw new Error(`Webhook failed with ${response.status}: ${await response.text()}`);
      await logDelivery(run, "webhook", "succeeded", { status: response.status }); return;
    }
    if (destination.type === "email_resend") {
      if (!process.env.RESEND_API_KEY) throw new Error("RESEND_API_KEY is not set.");
      if (!destination.to) throw new Error("Email destination is missing recipient.");
      const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.RESEND_API_KEY}` }, body: JSON.stringify({ from: destination.from || process.env.DEFAULT_EMAIL_FROM, to: destination.to, subject: destination.subject || task.name, text: output }) });
      if (!response.ok) throw new Error(`Resend email failed with ${response.status}: ${await response.text()}`);
      await logDelivery(run, "email_resend", "succeeded", { status: response.status }); return;
    }
    await logDelivery(run, "unknown", "failed", { destination }, "Unsupported destination type");
  } catch (error) { await logDelivery(run, destination.type, "failed", {}, error instanceof Error ? error.message : String(error)); throw error; }
}
async function logDelivery(run: TaskRun, destinationType: string, status: "succeeded" | "failed", payload: Record<string, unknown>, error?: string) {
  const supabase = createAdminClient();
  await supabase.from("delivery_events").insert({ task_run_id: run.id, user_id: run.user_id, destination_type: destinationType, status, payload, error: error || null });
}
