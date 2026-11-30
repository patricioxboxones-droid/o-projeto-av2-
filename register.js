import { supabaseClient, cors, methodNotAllowed } from "./_config.js";
export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (methodNotAllowed(req, res, "POST")) return;
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) return res.status(400).json({ error: "Preencha nome, e-mail e senha." });
    if (password.length < 6) return res.status(400).json({ error: "A senha precisa ter pelo menos 6 caracteres." });
    const { data, error } = await supabaseClient().auth.signUp({
      email, password, options: { data: { full_name: name } }
    });
    if (error) return res.status(400).json({ error: error.message });
    return res.status(201).json({
      message: data.session ? "Cadastro realizado com sucesso." : "Cadastro realizado. Verifique seu e-mail para confirmar a conta.",
      access_token: data.session?.access_token || null,
      user: data.user ? { id: data.user.id, email: data.user.email } : null
    });
  } catch (error) { return res.status(500).json({ error: error.message || "Erro interno." }); }
}
