#!/bin/sh
# O volume é montado como root; ajusta o dono e roda o app sem privilégios.
set -e
chown mesa /data
exec setpriv --reuid=mesa --regid=mesa --init-groups /app/bin/mesa start
