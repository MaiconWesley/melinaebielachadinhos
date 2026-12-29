import { responder } from "../../_lib/achadinhos.js";
export const onRequest = ({ request }) => responder(request, ["achados-do-dia", "achadinhos-do-momento"], "csv", "Achadinhos (Achados do Dia + Achadinhos do Momento) — fonte Melina & Biel");
