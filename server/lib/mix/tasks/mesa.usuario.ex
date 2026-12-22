defmodule Mix.Tasks.Mesa.Usuario do
  @shortdoc "Cria conta de fiscal, troca a senha ou remove"
  @moduledoc """
      mix mesa.usuario EMAIL "NOME"
      mix mesa.usuario remover EMAIL
  """
  use Mix.Task

  @requirements ["app.start"]

  @impl true
  def run(args), do: Mesa.Comando.usuario(args)
end
