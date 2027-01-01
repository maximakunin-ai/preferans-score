const names = ["Лёша", "Марина", "Серёжа"];
function normalizePlayers(input) {
  if (!Array.isArray(input) || input.length !== 3) throw new Error("Нужно указать очки всех трёх игроков.");
  const players = names.map(name => {
    const p = input.find(x => x.name === name);
    if (!p || !Number.isFinite(Number(p.points))) throw new Error("Проверь очки всех игроков.");
    return { name, points: Number(p.points), place: 0 };
  });
  const sorted = [...players].sort((a,b) => b.points-a.points);
  let place = 0;
  sorted.forEach((p,i) => {
    if (i === 0 || p.points !== sorted[i-1].points) place = i+1;
    players.find(x => x.name === p.name).place = place;
  });
  return players;
}
export async function onRequestPut({ request, env, params }) {
  try {
    const id = Number(params.id);
    if (!Number.isInteger(id) || id < 1) return Response.json({error:"Неверный номер партии."},{status:400});
    const body = await request.json();
    const players = normalizePlayers(body?.players);
    const gameDate = String(body?.gameDate || new Date().toISOString().slice(0, 10));
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(gameDate)) throw new Error("Неверная дата партии.");
    const result = await env.DB.prepare("UPDATE games SET players_json = ?, game_date = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(JSON.stringify(players), gameDate, id).run();
    if (!result.meta.changes) return Response.json({error:"Партия не найдена."},{status:404});
    return Response.json({ok:true,players});
  } catch (e) { return Response.json({error:e.message || "Не удалось обновить партию."},{status:400}); }
}
export async function onRequestDelete({ env, params }) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) return Response.json({error:"Неверный номер партии."},{status:400});
  const result = await env.DB.prepare("DELETE FROM games WHERE id = ?").bind(id).run();
  if (!result.meta.changes) return Response.json({error:"Партия не найдена."},{status:404});
  return Response.json({ok:true});
}