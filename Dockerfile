# Imagem única: backend Phoenix + frontend da raiz do repositório.
ARG ELIXIR=hexpm/elixir:1.19.4-erlang-28.5.0.2-debian-trixie-20260610-slim
ARG DEBIAN=debian:trixie-20260610-slim

FROM ${ELIXIR} AS build
RUN apt-get update && apt-get install -y --no-install-recommends build-essential git ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV MIX_ENV=prod
RUN mix local.hex --force && mix local.rebar --force
COPY server/mix.exs server/mix.lock ./
COPY server/config/config.exs server/config/prod.exs config/
RUN mix deps.get --only prod && mix deps.compile
COPY server/lib lib
COPY server/priv priv
COPY index.html login.html 404.html priv/site/
COPY css priv/site/css
COPY js priv/site/js
COPY img priv/site/img
RUN mix compile --warnings-as-errors
COPY server/config/runtime.exs config/
RUN mix release

FROM ${DEBIAN}
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 openssl libncurses6 ca-certificates poppler-utils tesseract-ocr tesseract-ocr-por && rm -rf /var/lib/apt/lists/*
RUN useradd --system --uid 1001 --no-create-home mesa
WORKDIR /app
COPY --from=build /app/_build/prod/rel/mesa ./
COPY server/entrada.sh /entrada.sh
COPY --chmod=755 server/usuario.sh /usr/local/bin/usuario
ENV LANG=C.UTF-8 PHX_SERVER=true DATABASE_PATH=/data/mesa.db RELEASE_TMP=/tmp HOME=/tmp
VOLUME /data
EXPOSE 4000
ENTRYPOINT ["sh", "/entrada.sh"]
