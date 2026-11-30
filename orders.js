import { cors, methodNotAllowed, authenticate, serverError } from "./_config.js";

const PAGAMENTOS = ["pix", "credito", "debito", "boleto", "dinheiro"];

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (methodNotAllowed(req, res, "GET", "POST")) return;
  try {
    const auth = await authenticate(req, res);
    if (!auth) return;
    const { user, db } = auth;

    if (req.method === "POST") {
      const { items, payment, installments = 1 } = req.body || {};
      const itensValidos = Array.isArray(items) && items.length > 0 && items.length <= 50 &&
        items.every((i) => Number.isInteger(i?.id) && Number.isInteger(i?.qty) && i.qty >= 1 && i.qty <= 99) &&
        new Set(items.map((i) => i.id)).size === items.length;
      if (!itensValidos) return res.status(400).json({ error: "Carrinho vazio ou inválido." });
      if (!PAGAMENTOS.includes(payment)) return res.status(400).json({ error: "Escolha uma forma de pagamento válida." });
      if (![1, 2, 3].includes(installments) || (payment !== "credito" && installments !== 1))
        return res.status(400).json({ error: "Parcelamento inválido." });

      // O preço e o total são calculados no banco, nunca pelo navegador.
      const { data, error } = await db.rpc("criar_pedido", {
        p_itens: items.map(({ id, qty }) => ({ id, qty })), p_pagamento: payment, p_parcelas: installments
      });
      if (error) {
        if (error.code === "P0001") return res.status(400).json({ error: error.message });
        throw error;
      }
      return res.status(201).json({ order: data });
    }

    const { data, error } = await db.from("pedidos").select("*").eq("cliente_id", user.id).order("id", { ascending: false });
    if (error) throw error;
    return res.status(200).json({ orders: data });
  } catch (error) { return serverError(res, error); }
}
