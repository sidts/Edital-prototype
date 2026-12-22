defmodule Mesa.Application do
  # See https://elixir.hexdocs.pm/Application.html
  # for more information on OTP Applications
  @moduledoc false

  use Application

  @impl true
  def start(_type, _args) do
    Mesa.Contas.preparar()

    children = [
      Mesa.Repo,
      {Ecto.Migrator,
       repos: Application.fetch_env!(:mesa, :ecto_repos), skip: skip_migrations?()},
      {Phoenix.PubSub, name: Mesa.PubSub},
      MesaWeb.Endpoint
      | leitor()
    ]

    # See https://elixir.hexdocs.pm/Supervisor.html
    # for other strategies and supported options
    opts = [strategy: :one_for_one, name: Mesa.Supervisor]
    Supervisor.start_link(children, opts)
  end

  # Tell Phoenix to update the endpoint configuration
  # whenever the application is updated.
  # Nos testes a leitura é chamada na mão.
  defp leitor, do: if(Application.get_env(:mesa, :leitor, true), do: [Mesa.Leitor], else: [])

  @impl true
  def config_change(changed, _new, removed) do
    MesaWeb.Endpoint.config_change(changed, removed)
    :ok
  end

  defp skip_migrations?() do
    # By default, sqlite migrations are run when using a release
    System.get_env("RELEASE_NAME") == nil
  end
end
