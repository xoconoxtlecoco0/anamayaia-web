# Alcance y trazabilidad con la ERS

Estado de los requisitos funcionales de la ERS (F3-02) en esta versión. «Parcial» indica que la funcionalidad existe, pero con una limitación anotada.

## Cuentas y perfil
| Requisito | Estado | Nota |
| --- | --- | --- |
| RF-CTA-01 Registro | Hecho | Correo y contraseña con confirmación de correo (depende de la configuración de Supabase). |
| RF-CTA-02 Inicio y cierre de sesión | Hecho | |
| RF-CTA-03 Recuperación de acceso | Hecho | Incluye la pantalla para crear la contraseña nueva. |
| RF-CTA-04 Acceso con Google | Pendiente | Prioridad S. |
| RF-CTA-05 Perfil | Parcial | Se edita volviendo a hacer la evaluación. |
| RF-CTA-06 Exportación | Hecho | Descarga JSON con todas las tablas del usuario. |
| RF-CTA-07 Eliminación | Hecho | Función `eliminar_mi_cuenta()`. |
| RF-CTA-08 Menores | Hecho | El rango 13–17 no es válido en la base de datos. |

## Evaluación inicial
| Requisito | Estado | Nota |
| --- | --- | --- |
| RF-EVA-01 a RF-EVA-02 | Hecho | Nueve preguntas; 13–17 se muestra pero bloquea. |
| RF-EVA-03 Interpretación | Parcial | Análisis determinista (sin IA) con corrección manual. |
| RF-EVA-04 Pregunta repetida | Hecho | La 5 se oculta si la 4 ya incluye la duración. |
| RF-EVA-05 Aclaración | Hecho | Se pide precisar cuando falta información. |
| RF-EVA-06 Opcionales | Hecho | Preguntas 7, 8 y 9. |
| RF-EVA-07 Recomendación | Hecho | No bloquea otros módulos. |

## Ejercicio
| Requisito | Estado | Nota |
| --- | --- | --- |
| RF-EJE-01 Rutina personalizada | Hecho | Rutina semanal por reglas según objetivo (bajar grasa, músculo, subir de peso, mantenerse), días, minutos y equipo; vista previa y confirmación. |
| RF-EJE-04 Registro de entrenamiento | Hecho | Series, repeticiones y carga opcional. |
| RF-EJE-08 Historial | Hecho | |
| RF-EJE-02 Modificación | Parcial | Editor de la rutina por día (ejercicios, series, repeticiones y duración). |
| RF-EJE-03, 05, 06, 07 | Pendiente | Modificación conversacional, comparación y reprogramación. |

## Alimentación
| Requisito | Estado | Nota |
| --- | --- | --- |
| RF-ALI-01 Orientación general | Hecho | Plan semanal orientativo de 3 a 5 comidas según objetivo y datos, a partir de un banco de platillos (sin IA y sin calorías). |
| RF-ALI-02 Registro manual | Hecho | |
| RF-ALI-09 Historial | Hecho | |
| RF-ALI-03 a 08 | Parcial | Plan semanal editable y alimentos a evitar. Falta revisión del banco de platillos por un profesional de la nutrición. |

> Cambio de alcance (2026-12-02): a petición del equipo, la aplicación ahora ofrece planes de alimentación para bajar grasa, ganar músculo o subir de peso. Los documentos de la ERS que dicen «sin dietas» deben actualizarse.

## Hábitos
| Requisito | Estado | Nota |
| --- | --- | --- |
| RF-HAB-01 Hábito propio | Parcial | Sin catálogo de hábitos predefinidos. |
| RF-HAB-02 Registro adaptable | Hecho | Sí/no, cantidad o duración. |
| RF-HAB-03 Evolución | Hecho | Distingue «sin registro» de «no realizado» (RN-06). |
| RF-HAB-06 Historial | Hecho | |
| RF-HAB-04, 05 | Pendiente | Recordatorios y apoyo ante interrupciones. |

## Asistente de IA
| Requisito | Estado | Nota |
| --- | --- | --- |
| RF-IA-01 Chat general | Hecho | |
| RF-IA-03, 04 RAG y distinción de fuente | Hecho | Búsqueda de texto completo en PostgreSQL; las respuestas sin fuente se marcan. Fuentes en borrador. |
| RF-IA-05 Solicitudes riesgosas | Hecho | Filtro previo a la IA. |
| RF-IA-06 Aclaración y límites | Parcial | Los límites se declaran; la aclaración depende del modelo. |
| RF-IA-09 Historial | Hecho | Se pueden eliminar conversaciones. |
| RF-IA-12 Fallos del proveedor | Hecho | No se guarda ni muestra una respuesta ficticia. |
| RF-IA-02 Contexto | Parcial | Resumen personal con permiso aparte (objetivo, tiempo, hábitos de la semana); se indica qué contexto se usó. No hay entradas contextuales por módulo. |
| RF-IA-07, 08 Memoria | Hecho | Permiso aparte; la IA propone y la persona confirma; reglas que impiden guardar datos médicos, de contacto o financieros; hasta 20 recuerdos que se ven, editan y borran en Privacidad. |
| RF-IA-10 Chat temporal | Parcial | Conversación temporal que no se guarda. Falta la búsqueda en conversaciones. |
| RF-IA-11 Propuesta de acción | Parcial | Crear un hábito con vista previa y confirmación; se registra la propuesta aceptada o rechazada en `propuestas_ia`. Otras acciones (editar rutinas, reprogramar) pendientes. |

## Privacidad, accesibilidad y conexión
| Requisito | Estado | Nota |
| --- | --- | --- |
| RF-PRV-01, 02 | Hecho | Consentimiento versionado y revocable. |
| RF-PRV-03 Aislamiento | Parcial | RLS en todas las tablas; falta la prueba con dos cuentas reales. |
| RF-PRV-04 Auditoría | Parcial | Consentimientos, solicitudes y eliminación. |
| RF-ACC-01 | Parcial | Semántica, foco visible, contraste y etiquetas; falta auditoría WCAG 2.2 AA. |
| RF-ACC-02, RF-OFF-01, 02 | Pendiente | |

## Requisitos no funcionales relevantes
- RNF-05 (TLS): lo aporta el alojamiento (Vercel y Supabase).
- RNF-08: cupo de uso de IA por persona; la protección contra fuerza bruta de inicio de sesión depende de Supabase Auth.
- RNF-11 (cobertura ≥ 80 % en componentes críticos): pendiente de medir.
- RNF-16 (respaldo y restauración): en el plan Free no hay respaldos automáticos, por eso se programó un respaldo semanal cifrado con ensayo de restauración en GitHub Actions (ver `docs/respaldo-y-restauracion.md`). Primer respaldo y ensayo de restauración correctos el 2026-12-02: la base restaurada coincidió con la original (26 tablas, 54 políticas, 7 funciones, 2 disparadores, 5 cuentas y sus datos).
