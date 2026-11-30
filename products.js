import { supabaseClient, cors, methodNotAllowed, serverError } from "./_config.js";
export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (methodNotAllowed(req, res, "GET")) return;
  try {
    const { data, error } = await supabaseClient().from("produtos").select("*").eq("ativo", true).order("id");
    if (error) throw error;
    return res.status(200).json({ products: data });
  } catch (error) { return serverError(res, error); }
}
