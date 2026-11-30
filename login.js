import { supabaseClient, cors, methodNotAllowed } from "./_config.js";
export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (methodNotAllowed(req, res, "POST")) return;
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: "Informe e-mail e senha." });
    const { data, error } = await supabaseClient().auth.signInWithPassword({ email, password });
    if (error) return res.status(401).json({ error: "E-mail ou senha incorretos." });
    return res.status(200).json({
      access_token: data.session.access_token,
      token_type: data.session.token_type,
      expires_at: data.session.expires_at,
      user: { id: data.user.id, email: data.user.email }
    });
  } catch (error) { return res.status(500).json({ error: error.message || "Erro interno." }); }
}
