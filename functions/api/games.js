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
export async function onRequestGet({ env }) {
  try {
    const { results } = await env.DB.prepare("SELECT id, players_json, created_at, game_date FROM games ORDER BY id ASC").all();
    return Response.json({ games: results.map(r => ({ id: r.id, players: JSON.parse(r.players_json), createdAt: r.created_at, gameDate: r.game_date })) });
  } catch (e) { return Response.json({error:"Не удалось прочитать базу данных: "+e.message},{status:500}); }
}
export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const players = normalizePlayers(body?.players);
    const gameDate = String(body?.gameDate || new Date().toISOString().slice(0, 10));
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(gameDate)) throw new Error("Неверная дата партии.");
    const result = await env.DB.prepare("INSERT INTO games (players_json, game_date) VALUES (?, ?)").bind(JSON.stringify(players), gameDate).run();
    return Response.json({ id: result.meta.last_row_id, players, gameDate }, { status: 201 });
  } catch (e) { return Response.json({ error: e.message || "Не удалось сохранить партию." }, { status: 400 }); }
}