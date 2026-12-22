defmodule Mesa.Repo do
  use Ecto.Repo,
    otp_app: :mesa,
    adapter: Ecto.Adapters.SQLite3
end
