/**
 * Stands in for Resend during browser tests, so no real email is ever sent.
 * A subject that contains "FAIL" is refused. GET /sent returns what arrived.
 */
import { createServer } from "node:http";

const sent = [];
createServer((request, response) => {
  const json = (status, body) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  };
  if (request.method === "GET") return json(200, request.url === "/sent" ? sent : { ok: true });
  let body = "";
  request.on("data", (chunk) => (body += chunk));
  request.on("end", () => {
    const email = JSON.parse(body);
    if (String(email.subject).includes("FAIL")) return json(500, { name: "application_error", message: "refused by the test" });
    sent.push(email);
    json(200, { id: `test-${sent.length}` });
  });
}).listen(Number(process.env.PORT ?? 4010));
