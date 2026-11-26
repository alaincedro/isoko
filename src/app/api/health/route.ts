/** Liveness check for the host (Render). Open even behind the demo password; says nothing about the data. */
export const dynamic = 'force-dynamic';
export function GET() { return Response.json({ ok: true }); }
