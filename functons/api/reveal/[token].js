export async function onRequestGet({ params, env }) {
  const token = String(params.token || "");
  if (!/^[a-f0-9]{64}$/.test(token))
    return Response.json({error:"This private link is invalid."},{status:404,headers:{"Cache-Control":"no-store"}});
  const row = await env.DB.prepare(
    "SELECT recipient_name FROM participants WHERE token = ? LIMIT 1"
  ).bind(token).first();
  if (!row) return Response.json({error:"This private link is invalid or unavailable."},{status:404,headers:{"Cache-Control":"no-store"}});
  return Response.json({recipient:row.recipient_name},{headers:{"Cache-Control":"no-store, private"}});
}
