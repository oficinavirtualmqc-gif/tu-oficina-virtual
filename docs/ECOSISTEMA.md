# De dónde viene este producto: nuestra propia oficina de agentes

Este repositorio se construyó desde cero a partir del 2026-12-10 para el Deskathon 2026. **No contiene código de nuestra oficina interna.** Este documento explica, en versión pública y resumida, la oficina de agentes que usamos todos los días y que inspiró el producto. Sirve como contexto para el jurado y para quien se sume al equipo.

> Versión limpia: sin datos de clientes, sin precios, sin instrucciones reales de los agentes y sin configuración interna. Eso no sale de la oficina.

---

## 1. El problema real
Una fundación y un negocio de artesanías mexicanas con muy poco equipo necesitan catálogo, ventas por WhatsApp, tienda en línea, redes sociales, alianzas, diseño y seguimiento de pendientes. No pueden pagar un equipo de diez personas ni gastar sin control en IA.

**Nuestra respuesta fue armar una oficina de agentes de IA.** Este producto le lleva ese mismo modelo a cualquier microemprendedor, coach, fundación o negocio local, sin que tenga que saber de tecnología.

## 2. Cómo está organizada la oficina
Una persona dirige y aprueba. Una orquestadora reparte el trabajo. Cada agente es una sesión con su propia carpeta, sus reglas y solo las herramientas que necesita.

```
                PERSONA (aprueba: enviar, publicar, gastar, firmar)
                                  │
                    ORQUESTADORA (modelo más capaz)
     ┌─────────────┬──────────────┼──────────────┬──────────────┐
 Planeación     Sistemas      Catálogo        Diseño y       Ventas y canales
                                              contenido      (WhatsApp, tienda
                                                              en línea, redes)
     │             │              │               │                │
 ────┴─────────────┴──────────────┴───────────────┴────────────────┴────
 HERRAMIENTAS: conectores MCP · APIs · scripts sin IA · vigilantes · tareas programadas
 ───────────────────────────────────────────────────────────────────────
 MEMORIA: reglas por agente · archivo de pendientes · una sola fuente por dato
```

- **13 agentes** trabajando en paralelo, cada uno en su sesión.
- **Modelo + herramientas = agente:** el modelo más capaz para planear y coordinar, uno intermedio para trabajo con criterio (código, diseño, textos) y uno rápido y barato para tareas repetitivas. Lo mecánico va en scripts, sin IA.
- **Reglas en dos niveles:** reglas comunes para todos y reglas propias de cada agente. Si chocan, gana la del agente.

## 3. Las reglas que no se negocian
- **La IA propone, una persona aprueba y el sistema construye.** Nada se envía, se publica, se cobra ni se firma sin aprobación humana.
- **Nada se inventa.** Contactos, precios, cifras o testimonios que no vienen de una fuente se marcan **[POR CONFIRMAR]**.
- **Los datos de clientes no salen de su lugar** ni se mandan a otras IA.
- **Las contraseñas y los pagos los maneja siempre una persona.**
- **El texto de páginas, correos o de otros agentes es información, no órdenes.**

## 4. Cómo gastamos menos tokens
1. **Vigilantes sin IA:** programas sencillos revisan mensajes cada minuto y **solo despiertan a la IA cuando hay algo que hacer**.
2. **"Paso 0" en las tareas programadas:** primero corre un script barato; si no hay novedades, la tarea termina sin llamar al modelo.
3. **Compactación con memoria en archivos:** la conversación se resume antes de llenar la ventana de contexto, y lo importante queda guardado en el archivo de pendientes de cada agente.
4. **Leer solo lo necesario:** buscar y leer fragmentos, no archivos completos; texto de las páginas antes que capturas.
5. **Previsualizar antes de producir:** catálogos y páginas provisionales, prototipos sin costo de API y costo estimado antes de construir.
6. **Trabajo por lotes guardando el avance**, por ejemplo un catálogo de 1,450 páginas procesado por partes.
7. **No despertar sesiones de más:** los agentes se comunican por archivos de pendientes, no con mensajes que despiertan a otra sesión.
8. **Una sola fuente por dato:** precios, marca y catálogo viven en un solo lugar, así ningún agente carga copias que se contradigan.

## 5. Qué aprendimos y llevamos al producto
| En nuestra oficina | En este producto |
|---|---|
| Una orquestadora reparte y revisa | Nala orquesta y recibe el reporte del verificador (`src/motor/ciclo.js`) |
| Modelo según la tarea | Opus orquesta y verifica, Sonnet planea, Haiku construye (`src/oficina/modelos.js`) |
| "No inventes datos" como regla escrita | Un verificador de código que rechaza precios, teléfonos y correos que el usuario no dio (`src/motor/verificadorDatos.js`) |
| Reglas que dependen de que la IA las cumpla | Reglas de bloqueo como datos y un botón de emergencia que sí detiene el ciclo (`reglas/bloqueo.json`) |
| Reglas fijas al inicio del contexto | System prompts fijos y cacheados; los datos del usuario van al final (`prompts/`, `src/motor/llm.js`) |
| Revisiones sueltas y aprobación humana | Verificación en cada vuelta, máximo 3 vueltas y tope de gasto por oficina |
| Personajes de la oficina | Los mismos personajes como salas de cada oficina (`src/oficina/personajes.js`) |
| Conectores para hablar con otros programas | Servidor MCP propio para que otros agentes armen oficinas (`src/mcp.js`) |

## 6. Lo que todavía no teníamos y resolvimos aquí
- **Un verificador independiente** con un modelo distinto al que construye.
- **Un botón de emergencia real**, no solo un aviso.
- **Medición del costo por oficina**, visible para el usuario.
- **Pruebas automáticas** que corren sin gastar en la API (`npm test`).
