import { responder } from "../../_lib/achadinhos.js";
export const onRequest = ({ request }) => responder(request, ["achados-do-dia"], "xml", "Achados do Dia — fonte Melina & Biel");
