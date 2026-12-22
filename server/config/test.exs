import Config

# Configure your database
#
# The MIX_TEST_PARTITION environment variable can be used
# to provide built-in test partitioning in CI environment.
# Run `mix help test` for more information.
config :mesa, Mesa.Repo,
  database: Path.expand("../mesa_test.db", __DIR__),
  pool_size: 5,
  pool: Ecto.Adapters.SQL.Sandbox

config :mesa,
  leitor: false,
  site_dir: Path.expand("../..", __DIR__),
  uploads_dir: Path.join(System.tmp_dir!(), "mesa_test_uploads"),
  cnpj_req: [plug: {Req.Test, Mesa.Cnpj}, retry: false]

# We don't run a server during test. If one is required,
# you can enable the server option below.
config :mesa, MesaWeb.Endpoint,
  http: [ip: {127, 0, 0, 1}, port: 4002],
  secret_key_base: "Q8YaK5hi/BObJwHJfOtYLfEjuo2pRRvUCWweSPVt8IlnNWc1ZH4R06/4E5TUUsrX",
  server: false

# Print only warnings and errors during test
config :logger, level: :warning

# Initialize plugs at runtime for faster test compilation
config :phoenix, :plug_init_mode, :runtime

# Sort query params output of verified routes for robust url comparisons
config :phoenix,
  sort_verified_routes_query_params: true

config :bcrypt_elixir, log_rounds: 4
