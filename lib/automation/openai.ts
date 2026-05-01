import OpenAI from "openai";
import type { AutomationTask } from "@/lib/types";
export async function executeAutomationTask(task: AutomationTask) {
  if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is not set.");
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const model = process.env.OPENAI_MODEL || "gpt-5.1-mini";
  const now = new Date().toISOString();
  const tools = task.tools_allowed?.includes("web_search") ? [{ type: "web_search_preview" as const }] : [];
  const response = await client.responses.create({ model, input: [{ role: "system", content: "You are an automation agent running inside the user's private automation hub. Complete the task precisely. Be factual, concise, and include links/source names when web search is used. High-impact external actions require explicit user approval outside this model response." }, { role: "user", content: `Current timestamp: ${now}\n\nTask name: ${task.name}\n\nTask instructions:\n${task.prompt}` }], ...(tools.length > 0 ? { tools } : {}) });
  const outputText = response.output_text;
  return outputText && outputText.trim().length > 0 ? outputText.trim() : JSON.stringify(response.output ?? response, null, 2);
}
