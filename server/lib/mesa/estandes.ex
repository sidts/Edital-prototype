defmodule Mesa.Estandes do
  @moduledoc "Mantém os registros `est:N`, com a análise dos arquivos enviados de cada estande."
  import Ecto.Query
  alias Mesa.{Registros, Regras, Repo}

  @doc "Refaz as análises e grava só as que mudaram. Chamar dentro de uma transação."
  def recalcular do
    leituras =
      Map.new(
        Repo.all(
          from a in "arquivos",
            where: not is_nil(a.leitura),
            select: {a.id, {a.sha256, a.leitura}}
        ),
        fn {id, {sha, json}} -> {id, {sha, Jason.decode!(json)}} end
      )

    grupos =
      for({"doc:" <> id, %{"n" => n} = d} <- Registros.por_prefixo("doc:"), n, do: {n, id, d})
      |> Enum.group_by(&elem(&1, 0), fn {_, id, d} -> {id, d} end)
      |> Map.new(fn {n, docs} -> {n, preparar(docs, leituras)} end)

    atuais = Map.new(Registros.por_prefixo("est:"))

    novas =
      for {n, docs} <- grupos, Enum.all?(docs, & &1.leitura), into: %{} do
        {"est:#{n}", n |> Regras.analisar(docs) |> Jason.encode!() |> Jason.decode!()}
      end

    vazias =
      for {"est:" <> n = k, v} <- atuais,
          v != nil,
          not is_map_key(grupos, String.to_integer(n)),
          into: %{},
          do: {k, nil}

    mudancas = novas |> Map.merge(vazias) |> Map.reject(fn {k, v} -> atuais[k] == v end)
    if mudancas != %{}, do: Registros.gravar(mudancas)
    :ok
  end

  # De arquivos idênticos fica um só, de preferência o que veio na pasta do estande.
  defp preparar(docs, leituras) do
    docs
    |> Enum.sort_by(fn {id, d} -> {not (Path.dirname(d["path"]) =~ ~r/estande/iu), id} end)
    |> Enum.map(fn {id, d} ->
      {sha, leitura} = leituras[id] || {id, nil}
      %{id: id, nm: d["nm"], sha: sha, leitura: leitura}
    end)
    |> Enum.uniq_by(& &1.sha)
  end
end
