export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare("SELECT id, players_json, created_at FROM games ORDER BY id ASC").all();
  return Response.json({ games: results.map(r => ({ id: r.id, players: JSON.parse(r.players_json), createdAt: r.created_at })) });
}
async function readPlayers(request) {
  const body = await request.json();
  const players = body?.players;
  const expected = ["Лёша", "Марина", "Серёжа"];
  if (!Array.isArray(players) || players.length !== 3) throw new Error("Нужно указать данные всех трёх игроков.");
  const normalized = expected.map(name => {
    const p = players.find(x => x.name === name);
    if (!p || ![1,2,3].includes(Number(p.place)) || !Number.isFinite(Number(p.points))) throw new Error("Проверь места и очки всех игроков.");
    return { name, place: Number(p.place), points: Number(p.points) };
  });
  if (new Set(normalized.map(p => p.place)).size !== 3) throw new Error("У каждого игрока должно быть своё место.");
  return normalized;
}
export async function onRequestPost({ request, env }) {
  try {
    const players = await readPlayers(request);
    const result = await env.DB.prepare("INSERT INTO games (players_json) VALUES (?)").bind(JSON.stringify(players)).run();
    return Response.json({ id: result.meta.last_row_id }, { status: 201 });
  } catch (e) { return Response.json({ error: e.message || "Не удалось сохранить партию." }, { status: 400 }); }
}
export async function onRequestPut({ request, env, params }) {
  try {
    const id = Number(params.path);
    if (!Number.isInteger(id) || id < 1) return Response.json({error:"Неверный номер партии."},{status:400});
    const players = await readPlayers(request);
    const result = await env.DB.prepare("UPDATE games SET players_json = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(JSON.stringify(players), id).run();
    if (!result.meta.changes) return Response.json({error:"Партия не найдена."},{status:404});
    return Response.json({ ok: true });
  } catch (e) { return Response.json({ error: e.message || "Не удалось обновить партию." }, { status: 400 }); }
}
export async function onRequestDelete({ env, params }) {
  const id = Number(params.path);
  if (!Number.isInteger(id) || id < 1) return Response.json({error:"Неверный номер партии."},{status:400});
  const result = await env.DB.prepare("DELETE FROM games WHERE id = ?").bind(id).run();
  if (!result.meta.changes) return Response.json({error:"Партия не найдена."},{status:404});
  return Response.json({ ok: true });
}