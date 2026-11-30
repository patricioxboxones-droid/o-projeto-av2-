import { cors, methodNotAllowed, authenticate, serverError } from "./_config.js";

const CAMPOS = ["nome", "telefone", "cpf", "cep", "endereco", "numero", "bairro", "cidade", "uf"];

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (methodNotAllowed(req, res, "GET", "PUT")) return;
  try {
    const auth = await authenticate(req, res);
    if (!auth) return;
    const { user, db } = auth;

    if (req.method === "PUT") {
      const c = {};
      for (const k of CAMPOS) c[k] = String(req.body?.[k] ?? "").trim().slice(0, 120);
      c.uf = c.uf.toUpperCase();
      for (const k of ["telefone", "cpf", "cep"]) c[k] = c[k].replace(/\D/g, "");
      if (CAMPOS.some((k) => !c[k])) return res.status(400).json({ error: "Preencha todos os campos do cadastro." });
      if (!/^\d{10,11}$/.test(c.telefone)) return res.status(400).json({ error: "Telefone inválido (use DDD + número)." });
      if (!/^\d{11}$/.test(c.cpf)) return res.status(400).json({ error: "O CPF precisa ter 11 números." });
      if (!/^\d{8}$/.test(c.cep)) return res.status(400).json({ error: "O CEP precisa ter 8 números." });
      if (!/^[A-Z]{2}$/.test(c.uf)) return res.status(400).json({ error: "UF inválida." });
      const { data, error } = await db.from("clientes").upsert({ id: user.id, ...c }).select().single();
      if (error) throw error;
      return res.status(200).json({ cliente: data });
    }

    const { data: cliente, error } = await db.from("clientes").select("*").eq("id", user.id).maybeSingle();
    if (error) throw error;
    return res.status(200).json({
      user: { id: user.id, email: user.email, name: cliente?.nome || user.user_metadata?.full_name || "" },
      cliente
    });
  } catch (error) { return serverError(res, error); }
}
