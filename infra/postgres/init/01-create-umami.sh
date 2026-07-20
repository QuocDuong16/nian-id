#!/bin/sh
set -eu

psql --set=ON_ERROR_STOP=1 --set=umami_password="$UMAMI_DB_PASSWORD" --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-SQL
  CREATE USER umami WITH PASSWORD :'umami_password';
  CREATE DATABASE umami OWNER umami;
SQL
