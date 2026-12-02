#!/usr/bin/env bash
# Ensayo de restauración: abre el respaldo cifrado más reciente y lo restaura en una base PostgreSQL VACÍA
# (un contenedor temporal, nunca la base real) para comprobar que el respaldo sirve de verdad.
#
# Variables: RESPALDO_CLAVE, y la conexión de PostgreSQL de prueba (PGHOST, PGUSER, PGPASSWORD, PGDATABASE).
# Uso:  bash scripts/respaldo/restaurar-prueba.sh respaldo-2026-12-06_0900.tar.gz.gpg
set -euo pipefail

archivo="${1:?Indica el archivo .tar.gz.gpg a restaurar}"
: "${RESPALDO_CLAVE:?Falta RESPALDO_CLAVE}"
aqui="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
trabajo="$(mktemp -d)"
trap 'rm -rf "$trabajo"' EXIT

echo "== Descifrando $archivo"
gpg --batch --yes --pinentry-mode loopback --passphrase "$RESPALDO_CLAVE" --decrypt --output "$trabajo/respaldo.tar.gz" "$archivo"
tar -C "$trabajo" -xzf "$trabajo/respaldo.tar.gz"
echo "== Conteos guardados al hacer el respaldo:"; cat "$trabajo/conteos.txt"

echo "== Preparando una base vacía parecida a Supabase (roles, esquema auth y auth.uid())"
psql -v ON_ERROR_STOP=1 <<'SQL'
do $$ begin
  create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin
  create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin
  create role service_role nologin; exception when duplicate_object then null; end $$;
do $$ begin
  create role supabase_admin nologin; exception when duplicate_object then null; end $$;
do $$ begin
  create role supabase_auth_admin nologin; exception when duplicate_object then null; end $$;
do $$ begin
  create role dashboard_user nologin; exception when duplicate_object then null; end $$;
create schema if not exists auth;
create extension if not exists pgcrypto;
create extension if not exists vector;
create or replace function auth.uid() returns uuid language sql stable as
  $f$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $f$;
SQL

echo "== Restaurando cuentas (auth) y datos de la aplicación (public)"
# Los avisos de privilegios o roles propios de Supabase no impiden la restauración; lo importante lo valida verificar.sql.
pg_restore --no-owner --dbname="$PGDATABASE" "$trabajo/auth.dump" || echo "(avisos al restaurar auth: se revisan abajo)"
pg_restore --no-owner --dbname="$PGDATABASE" "$trabajo/public.dump" || echo "(avisos al restaurar public: se revisan abajo)"

echo "== Verificando que lo restaurado es utilizable"
psql -v ON_ERROR_STOP=1 -f "$aqui/verificar.sql"

echo "== Comparando lo restaurado con la base original (deben coincidir)"
psql -v ON_ERROR_STOP=1 -At -f "$aqui/conteos.sql" | sort > "$trabajo/conteos_restaurados.txt"
if ! diff "$trabajo/conteos.txt" "$trabajo/conteos_restaurados.txt"; then
  echo "FALLA: la base restaurada no coincide con la original (< original, > restaurada)"; exit 1
fi
echo "Coinciden todos los conteos:"; cat "$trabajo/conteos_restaurados.txt"
echo "== ENSAYO DE RESTAURACIÓN CORRECTO"
