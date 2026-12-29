import { responder } from "../../_lib/achadinhos.js";
export const onRequest = ({ request }) => responder(request, ["achadinhos-do-momento"], "xml", "Achadinhos do Momento — fonte Melina & Biel");
