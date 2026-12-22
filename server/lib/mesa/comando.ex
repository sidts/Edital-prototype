defmodule Mesa.Comando do
  @moduledoc "Gerência de contas pelo terminal: `mix mesa.usuario` ou `usuario`, no container."

  def usuario(["remover", email]) do
    if Mesa.Contas.remover(email),
      do: IO.puts("Conta removida: #{email}"),
      else: IO.puts("Não existe conta com esse e-mail.")
  end

  def usuario([email, nome]) do
    senha = Base.url_encode64(:crypto.strong_rand_bytes(12), padding: false)

    case Mesa.Contas.salvar(email, nome, senha) do
      {:ok, email} -> IO.puts("Conta pronta.\nE-mail: #{email}\nSenha: #{senha}")
      {:error, msg} -> IO.puts(msg)
    end
  end

  def usuario(_) do
    IO.puts("""
    Uso: usuario EMAIL "NOME"     cria a conta ou troca a senha
         usuario remover EMAIL    remove a conta
    """)
  end
end
