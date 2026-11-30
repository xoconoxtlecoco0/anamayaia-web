#!/usr/bin/env bash
# Respaldo cifrado de la base de datos de AnamayaIA (Supabase).
# Genera "respaldo-FECHA.tar.gz.gpg" con:
#   - public.dump : esquema y datos de la aplicación (tablas, políticas RLS, funciones y datos)
#   - auth.dump   : cuentas (auth.users y auth.identities) para poder conservar los inicios de sesión
# El archivo se cifra con AES-256 porque contiene datos personales y de salud.
#
# Variables de entorno obligatorias:
#   SUPABASE_DB_URL  cadena del "Session pooler" de Supabase (Project Settings > Database > Connection string)
#   RESPALDO_CLAVE   frase de cifrado (guárdala también fuera de GitHub: sin ella el respaldo no se puede abrir)
set -euo pipefail

: "${SUPABASE_DB_URL:?Falta el secreto SUPABASE_DB_URL (cadena del Session pooler de Supabase)}"
: "${RESPALDO_CLAVE:?Falta el secreto RESPALDO_CLAVE (frase para cifrar el respaldo)}"

fecha="$(date -u +%Y-%m-%d_%H%M)"
trabajo="$(mktemp -d)"
trap 'rm -rf "$trabajo"' EXIT

echo "== Cliente: $(pg_dump --version)"
echo "== Servidor: $(psql "$SUPABASE_DB_URL" -Atc 'show server_version')"

echo "== Volcado del esquema public"
pg_dump "$SUPABASE_DB_URL" --schema=public --no-owner --format=custom --file="$trabajo/public.dump"

echo "== Volcado de las cuentas (auth.users y auth.identities)"
pg_dump "$SUPABASE_DB_URL" --table=auth.users --table=auth.identities --no-owner --format=custom --file="$trabajo/auth.dump"

echo "== Conteos de referencia"
psql "$SUPABASE_DB_URL" -At -F ' = ' -c "
  select 'cuentas', count(*) from auth.users
  union all select 'perfiles', count(*) from public.perfiles_usuario
  union all select 'rutinas', count(*) from public.rutinas
  union all select 'habitos', count(*) from public.habitos
  union all select 'sesiones', count(*) from public.sesiones_ejercicio
  union all select 'conversaciones', count(*) from public.conversaciones;" | tee "$trabajo/conteos.txt"

tar -C "$trabajo" -czf "$trabajo/respaldo.tar.gz" public.dump auth.dump conteos.txt

gpg --batch --yes --pinentry-mode loopback --passphrase "$RESPALDO_CLAVE" \
    --symmetric --cipher-algo AES256 --output "respaldo-$fecha.tar.gz.gpg" "$trabajo/respaldo.tar.gz"

echo "== Respaldo creado: respaldo-$fecha.tar.gz.gpg ($(du -h "respaldo-$fecha.tar.gz.gpg" | cut -f1))"
