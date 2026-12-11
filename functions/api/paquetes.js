// GET /api/paquetes  → paquetes estándar y reglas de costo (precios [POR CONFIRMAR] hasta que Arely decida)
import { PAQUETES, REGLAS_DE_COSTO } from "../../src/oficina/paquetes.js";

export const onRequestGet = () => Response.json({ paquetes: PAQUETES, reglas: REGLAS_DE_COSTO });
