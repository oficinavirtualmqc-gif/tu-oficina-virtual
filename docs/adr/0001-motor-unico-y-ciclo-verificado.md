# ADR 0001: Un solo motor para todos los avatares y un ciclo con verificación

- **Fecha:** 2026-12-11
- **Estado:** propuesta (falta el OK de Arely)

## Contexto
Hay 7 avatares y menos de un día para entregar. Las bases del Deskathon premian que el producto funcione de punta a punta (30 puntos) y que los agentes hagan el trabajo (25 puntos).

## Decisión
1. **Un solo motor** con plantillas por avatar, en lugar de 7 flujos distintos. Tres avatares llevan además un entregable a la medida.
2. **El orquestador es código, no IA:** reparte, reintenta y aplica los topes sin gastar tokens.
3. **Planea uno capaz, implementa uno barato y verifica uno capaz:** Sonnet planea y verifica, Haiku construye.
4. **Dos verificadores:** uno sin IA para los datos (nada inventado) y uno con IA para la calidad. Máximo 2 reintentos.
5. **Todo es borrador:** el producto no envía ni publica nada en nombre del usuario.

## Por qué
- Un motor único es lo único que alcanza a quedar completo y probado antes del sábado.
- Lo determinista en código es más barato y más confiable que pedírselo a un modelo.
- El verificador de datos sin IA ataca el riesgo más grave (inventar precios o teléfonos) sin costo de tokens.
- "Todo es borrador" es el mismo principio con el que opera nuestra oficina interna: la IA propone y la persona aprueba.

## Alternativas descartadas
- **Un flujo por avatar:** no alcanza el tiempo.
- **Un orquestador con IA:** más caro y menos predecible para la demo en vivo.
- **Enviar mensajes reales por WhatsApp:** requiere cuentas del usuario y su aprobación; queda como siguiente versión.
