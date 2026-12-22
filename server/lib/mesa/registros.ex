defmodule Mesa.Registros do
  @moduledoc """
  Dados compartilhados da campanha, guardados como pares chave/valor (JSON).

  O frontend conhece os dados fictícios iniciais; aqui ficam só as diferenças.
  Cada gravação recebe uma revisão crescente, e o navegador pede o que mudou
  desde a última que viu. Em edição simultânea do mesmo registro vale a última;
  o histórico (`log:`) só aceita inclusão.
  """
  import Ecto.Query
  alias Mesa.Repo

  @epoca "_epoca"
  @chave ~r/\A(al|st|comp|assist|file|pend|rule|camp|log|doc):[A-Za-z0-9_:.-]{1,80}\z/
  @max_mudancas 2_000

  @doc "Grava as mudanças do cliente e devolve tudo o que mudou desde `desde`."
  def sincronizar(epoca_cliente, desde, mudancas, quem) do
    with :ok <- validar(mudancas) do
      mudancas = Map.new(mudancas, &assinar(&1, quem))
      atual = epoca()

      if epoca_cliente not in [nil, atual] do
        {:ok, %{epoca: atual, reiniciado: true}}
      else
        if mudancas != %{}, do: {:ok, _} = Repo.transaction(fn -> gravar_do_cliente(mudancas) end)
        {rev, novas} = desde(desde)
        {:ok, %{epoca: atual, rev: rev, mudancas: novas}}
      end
    end
  end

  @doc "Grava pares chave/valor numa nova revisão. Chamar dentro de uma transação."
  def gravar(mudancas) do
    rev = (Repo.one(from r in "registros", select: max(r.rev)) || 0) + 1

    {logs, outros} =
      mudancas
      |> Enum.map(fn {k, v} -> %{chave: k, valor: Jason.encode!(v), rev: rev} end)
      |> Enum.split_with(&String.starts_with?(&1.chave, "log:"))

    inserir(logs, on_conflict: :nothing)
    inserir(outros, on_conflict: {:replace, [:valor, :rev]}, conflict_target: :chave)
    rev
  end

  def buscar(chave) do
    json = Repo.one(from r in "registros", where: r.chave == ^chave, select: r.valor)
    json && Jason.decode!(json)
  end

  def por_prefixo(prefixo) do
    from(r in "registros", where: like(r.chave, ^(prefixo <> "%")), select: {r.chave, r.valor})
    |> Repo.all()
    |> Enum.map(fn {k, v} -> {k, Jason.decode!(v)} end)
  end

  # Do documento, o navegador só pode mudar o estande; o resto vem da leitura.
  defp gravar_do_cliente(mudancas) do
    {docs, outras} = Map.split_with(mudancas, fn {k, _} -> String.starts_with?(k, "doc:") end)

    docs =
      for {k, %{"n" => n}} <- docs,
          n == nil or n in 101..140,
          atual = buscar(k),
          into: %{},
          do: {k, Map.put(atual, "n", n)}

    gravar(Map.merge(outras, docs))
    if docs != %{}, do: Mesa.Estandes.recalcular()
  end

  defp inserir(linhas, opts) do
    linhas |> Enum.chunk_every(500) |> Enum.each(&Repo.insert_all("registros", &1, opts))
  end

  defp desde(desde) do
    linhas =
      Repo.all(
        from r in "registros",
          where: r.rev > ^desde and r.chave != @epoca,
          select: {r.chave, r.valor, r.rev}
      )

    {linhas |> Enum.map(&elem(&1, 2)) |> Enum.max(fn -> desde end),
     Map.new(linhas, fn {k, v, _} -> {k, Jason.decode!(v)} end)}
  end

  defp epoca do
    busca = from r in "registros", where: r.chave == @epoca, select: r.valor

    case Repo.one(busca) do
      nil ->
        novo = Jason.encode!(Base.encode16(:crypto.strong_rand_bytes(8), case: :lower))

        Repo.insert_all("registros", [%{chave: @epoca, valor: novo, rev: 0}],
          on_conflict: :nothing
        )

        busca |> Repo.one!() |> Jason.decode!()

      valor ->
        Jason.decode!(valor)
    end
  end

  # Quem fez é sempre quem está logado, não o que o navegador disser.
  defp assinar({"log:" <> _ = k, %{"l" => [quando, _, msg]}}, quem),
    do: {k, %{"l" => [quando, quem, msg]}}

  defp assinar({"assist:" <> _ = k, %{} = v}, quem), do: {k, Map.put(v, "quem", quem)}
  defp assinar(par, _), do: par

  defp validar(m) when is_map(m) and map_size(m) <= @max_mudancas do
    if Enum.all?(m, fn {k, v} -> k =~ @chave and valor_ok?(k, v) end),
      do: :ok,
      else: {:error, "Registro inválido."}
  end

  defp validar(_), do: {:error, "Mudanças inválidas."}

  defp valor_ok?("log:" <> _, v),
    do: match?(%{"l" => [a, b, c]} when is_binary(a) and is_binary(b) and is_binary(c), v)

  defp valor_ok?(_, v), do: is_map(v) or is_nil(v)
end
