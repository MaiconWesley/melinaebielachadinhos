import { responder } from "../../_lib/achadinhos.js";
export const onRequest = ({ request }) => responder(request, ["achados-do-dia"], "json", "Achados do Dia — fonte Melina & Biel");
