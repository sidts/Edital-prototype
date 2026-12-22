#!/bin/sh
# Roda no app que já está no ar. Os argumentos vão em base64 para aceitar qualquer caractere.
lista=""
for a in "$@"; do lista="$lista\"$(printf '%s' "$a" | base64 -w0)\","; done
exec /app/bin/mesa rpc "[${lista%,}] |> Enum.map(&Base.decode64!/1) |> Mesa.Comando.usuario()"
