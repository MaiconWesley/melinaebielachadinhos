import { responder } from "../../_lib/achadinhos.js";
export const onRequest = ({ request }) => responder(request, ["achadinhos-do-momento"], "csv", "Achadinhos do Momento — fonte Melina & Biel");
