defmodule Mesa.Contas do
  @moduledoc """
  Contas dos fiscais e sessões.

  Não há cadastro aberto: as contas são criadas por comando no servidor. O banco
  guarda só o hash da senha e do token de sessão.
  """
  import Ecto.Query
  alias Mesa.Repo

  @dias 14
  @tentativas 10
  @janela_s 15 * 60
  @tabela :mesa_tentativas

  def dias_sessao, do: @dias

  @doc "Cria a tabela de tentativas. Chamar uma vez, na partida do app."
  def preparar, do: :ets.new(@tabela, [:named_table, :public, write_concurrency: true])

  @doc "Cria a conta ou, se o e-mail já existe, troca o nome e a senha e encerra as sessões."
  def salvar(email, nome, senha) do
    email = normalizar(email)
    nome = String.trim(nome)

    cond do
      not (email =~ ~r/\A[^\s@]+@[^\s@]+\.[^\s@]+\z/) ->
        {:error, "E-mail inválido."}

      nome == "" ->
        {:error, "Informe o nome."}

      String.length(senha) < 10 or byte_size(senha) > 72 ->
        {:error, "A senha precisa ter de 10 a 72 caracteres."}

      true ->
        Repo.transaction(fn ->
          Repo.insert_all(
            "usuarios",
            [%{email: email, nome: nome, senha_hash: Bcrypt.hash_pwd_salt(senha)}],
            on_conflict: {:replace, [:nome, :senha_hash]},
            conflict_target: :email
          )

          id = Repo.one!(from u in "usuarios", where: u.email == ^email, select: u.id)
          Repo.delete_all(from s in "sessoes", where: s.usuario_id == ^id)
          email
        end)
    end
  end

  def remover(email) do
    email = normalizar(email)

    {:ok, n} =
      Repo.transaction(fn ->
        ids = Repo.all(from u in "usuarios", where: u.email == ^email, select: u.id)
        Repo.delete_all(from s in "sessoes", where: s.usuario_id in ^ids)
        {n, _} = Repo.delete_all(from u in "usuarios", where: u.id in ^ids)
        n
      end)

    n == 1
  end

  @doc "Confere e-mail e senha e abre uma sessão. Limita as tentativas erradas por e-mail e origem."
  def entrar(email, senha, origem) do
    email = normalizar(email)
    chave = {email, origem}

    if bloqueado?(chave) do
      {:error, :bloqueado}
    else
      usuario =
        Repo.one(
          from u in "usuarios",
            where: u.email == ^email,
            select: %{id: u.id, nome: u.nome, senha_hash: u.senha_hash}
        )

      if senha_confere?(usuario, senha) do
        :ets.delete(@tabela, chave)
        {:ok, abrir_sessao(usuario.id)}
      else
        contar_erro(chave)
        {:error, :invalido}
      end
    end
  end

  def usuario_da_sessao(token) when is_binary(token) do
    Repo.one(
      from s in "sessoes",
        join: u in "usuarios",
        on: u.id == s.usuario_id,
        where: s.token_hash == ^hash(token) and s.expira_em > ^agora(),
        select: %{nome: u.nome, email: u.email}
    )
  end

  def usuario_da_sessao(_), do: nil

  def sair(token) when is_binary(token) do
    Repo.delete_all(from s in "sessoes", where: s.token_hash == ^hash(token))
    :ok
  end

  def sair(_), do: :ok

  defp abrir_sessao(id) do
    token = Base.url_encode64(:crypto.strong_rand_bytes(32), padding: false)
    Repo.delete_all(from s in "sessoes", where: s.expira_em <= ^agora())

    Repo.insert_all("sessoes", [
      %{token_hash: hash(token), usuario_id: id, expira_em: agora() + @dias * 86_400}
    ])

    token
  end

  # Gasta o mesmo tempo quando o e-mail não existe, para não revelar quem tem conta.
  defp senha_confere?(nil, _), do: Bcrypt.no_user_verify()
  defp senha_confere?(u, senha), do: Bcrypt.verify_pass(senha, u.senha_hash)

  defp bloqueado?(chave) do
    case :ets.lookup(@tabela, chave) do
      [{_, n, ate}] -> n >= @tentativas and ate > agora()
      [] -> false
    end
  end

  defp contar_erro(chave) do
    :ets.select_delete(@tabela, [{{:_, :_, :"$1"}, [{:"=<", :"$1", agora()}], [true]}])
    :ets.update_counter(@tabela, chave, {2, 1}, {chave, 0, agora() + @janela_s})
  end

  defp agora, do: System.system_time(:second)
  defp hash(token), do: Base.encode16(:crypto.hash(:sha256, token), case: :lower)
  defp normalizar(email), do: email |> String.trim() |> String.downcase()
end
