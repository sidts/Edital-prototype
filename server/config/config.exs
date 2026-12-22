# This file is responsible for configuring your application
# and its dependencies with the aid of the Config module.
#
# This configuration file is loaded before any dependency and
# is restricted to this project.

# General application configuration
import Config

config :mesa,
  ecto_repos: [Mesa.Repo],
  generators: [timestamp_type: :utc_datetime]

# Configure the endpoint
config :mesa, MesaWeb.Endpoint,
  url: [host: "localhost"],
  adapter: Bandit.PhoenixAdapter,
  render_errors: [
    formats: [json: MesaWeb.ErrorJSON],
    layout: false
  ],
  pubsub_server: Mesa.PubSub

# Toda transação aqui grava; :immediate evita disputa de trava no SQLite.
config :mesa, Mesa.Repo, default_transaction_mode: :immediate, busy_timeout: 5_000

config :mesa,
  limite_zip_aberto: 300_000_000,
  limite_zip_arquivos: 2_000

# Configure Elixir's Logger
config :logger, :default_formatter,
  format: "$time $metadata[$level] $message\n",
  metadata: [:request_id]

# Use Jason for JSON parsing in Phoenix
config :phoenix, :json_library, Jason
config :phoenix, :filter_parameters, ["password", "senha"]

# Import environment specific config. This must remain at the bottom
# of this file so it overrides the configuration defined above.
import_config "#{config_env()}.exs"
