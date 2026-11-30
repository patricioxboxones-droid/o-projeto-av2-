import "dotenv/config"; // carrega backend/.env localmente; na Vercel não faz nada (variáveis vêm do painel)
import { createClient } from "@supabase/supabase-js";

export function supabaseClient(token) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Configure SUPABASE_URL e SUPABASE_ANON_KEY nas variáveis de ambiente.");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    // com o token, o banco aplica as regras (RLS) em nome do usuário logado
    ...(token ? { global: { headers: { Authorization: `Bearer ${token}` } } } : {})
  });
}
export function cors(req, res) {
  const origin = (process.env.FRONTEND_URL || "*").trim().replace(/\/+$/, "");
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") { res.status(204).end(); return true; }
  return false;
}
export function methodNotAllowed(req, res, ...methods) {
  if (!methods.includes(req.method)) { res.status(405).json({ error: "Método não permitido." }); return true; }
  return false;
}
// Valida o token. Se for inválido, já responde 401 e devolve null.
export async function authenticate(req, res) {
  const authorization = req.headers.authorization || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : null;
  if (!token) { res.status(401).json({ error: "Token não informado." }); return null; }
  const { data, error } = await supabaseClient().auth.getUser(token);
  if (error || !data.user) { res.status(401).json({ error: "Token inválido ou expirado." }); return null; }
  return { user: data.user, db: supabaseClient(token) };
}
export function serverError(res, error) {
  console.error(error);
  return res.status(500).json({ error: "Erro interno. Veja os logs do backend e confira se o supabase/schema.sql foi executado." });
}
