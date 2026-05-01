import parser from "cron-parser";
export function nextDateFromCron(expression: string, timezone = "UTC", from = new Date()) {
  try { const interval = parser.parseExpression(expression, { currentDate: from, tz: timezone }); return interval.next().toDate().toISOString(); }
  catch { throw new Error(`Invalid cron expression: ${expression}`); }
}
