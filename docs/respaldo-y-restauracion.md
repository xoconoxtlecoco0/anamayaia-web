# Respaldo y restauración de la base de datos (RNF-16)

Supabase Free **no incluye respaldos automáticos**, así que AnamayaIA los hace por su cuenta, sin costo.

## Dónde conviene hacerlo (y por qué)

| Opción | Costo | Veredicto |
|---|---|---|
| **GitHub Actions semanal + `pg_dump` cifrado** (la que se implementó) | Gratis | Elegida: ya usamos GitHub, no requiere servidores, y al conectarse cada semana evita que Supabase pause el proyecto. |
| Respaldos diarios de Supabase (plan Pro) | De pago | Descartada por la regla de usar solo tecnología gratuita. |
| Exportar datos desde la app (Privacidad) | Gratis | Sirve a cada persona para llevarse **sus** datos, pero no respalda toda la base. |
| `pg_dump` manual desde una computadora | Gratis | Útil como copia extra antes de una demostración, pero depende de que alguien se acuerde. |

## Cómo funciona

El flujo [`respaldo.yml`](../.github/workflows/respaldo.yml) se ejecuta cada domingo (y se puede lanzar a mano desde la pestaña *Actions*):

1. **Respaldar**: copia los esquemas `public` y `privado` (tablas, políticas de seguridad, funciones, disparadores y datos) y las cuentas (`auth.users`, `auth.identities`), las cifra con AES-256 y las guarda como archivo del flujo durante 90 días.
2. **Probar la restauración**: descarga ese respaldo, lo descifra y lo restaura en una base PostgreSQL temporal vacía. Después comprueba que existen las 26 tablas, que conservan la seguridad por fila (RLS), que están las políticas y funciones, y que el catálogo, las fuentes, los videos, los perfiles y las cuentas se recuperaron. Por último compara filas, tablas, políticas, funciones y disparadores con los de la base original: deben ser idénticos. Si algo falla, el flujo se pone en rojo.

Así un respaldo no es solo «un archivo guardado»: cada semana se demuestra que **se puede restaurar**.

## Configuración (una sola vez)

Los secretos los escribe una persona del equipo directamente en GitHub; nadie más necesita verlos.

1. **Cadena de conexión.** En Supabase: *Project Settings → Database → Connection string → Session pooler* (puerto 5432). Copia la cadena y reemplaza `[YOUR-PASSWORD]` por la contraseña de la base (si tiene símbolos como `@` o `#`, escríbelos codificados: `%40`, `%23`). Se usa el *pooler* porque los servidores de GitHub no tienen IPv6.
2. **Frase de cifrado.** Inventa una frase larga y aleatoria (20 caracteres o más) y guárdala también en un lugar seguro **fuera de GitHub**: sin ella el respaldo no se puede abrir.
3. **Guardar los secretos.** La forma más segura es el asistente `node scripts/respaldo/guardar-secretos.mjs`, que solo pide la contraseña y genera la frase. Como alternativa, a mano (cada comando pide el valor sin mostrarlo):

   ```powershell
   gh secret set SUPABASE_DB_URL
   gh secret set RESPALDO_CLAVE
   ```

4. **Primera ejecución.** En GitHub: *Actions → Respaldo de la base de datos → Run workflow*. Debe terminar en verde con los dos trabajos.

> El repositorio es público: por eso los respaldos **siempre van cifrados** y la frase nunca se escribe en el código ni en las conversaciones.

## Restauración real (si algún día hace falta)

1. Descarga el archivo `respaldo-bd` desde *Actions* (el último trabajo exitoso) y descifra con `gpg --decrypt respaldo-FECHA.tar.gz.gpg > respaldo.tar.gz`; luego `tar -xzf respaldo.tar.gz`.
2. Crea un proyecto nuevo de Supabase y ejecuta en el *SQL Editor* los archivos `supabase/migrations` solo si prefieres reconstruir el esquema desde cero; si no, restaura directamente:
   - `pg_restore --no-owner --data-only --dbname "<conexión>" auth.dump` (cuentas; las contraseñas se conservan cifradas).
   - `pg_restore --no-owner --clean --if-exists --dbname "<conexión>" public.dump` (aplicación).
3. Comprueba con `scripts/respaldo/verificar.sql` y actualiza las variables de Vercel (`NEXT_PUBLIC_SUPABASE_URL` y la clave publicable) si el proyecto es nuevo.

## Límites conocidos

- Cobertura semanal: lo registrado después del último domingo podría perderse. Antes de una demostración o cambio grande conviene lanzar el flujo a mano.
- El respaldo no incluye la configuración del proyecto de Supabase (correos de confirmación, URLs permitidas, proveedor de autenticación): están descritos en la documentación y se vuelven a capturar al crear un proyecto nuevo.
- Los archivos duran 90 días en GitHub; para conservar uno más tiempo, descárgalo y guárdalo en un lugar seguro.
