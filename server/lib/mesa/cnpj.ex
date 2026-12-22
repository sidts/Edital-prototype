defmodule Mesa.Cnpj do
  @moduledoc "Consulta de CNPJ na BrasilAPI (dados públicos da Receita), com cache de 24 horas."
  import Ecto.Query
  alias Mesa.Repo

  @url "https://brasilapi.com.br/api/cnpj/v1/"
  @validade_h 24

  def consultar(texto) do
    cnpj = texto |> String.upcase() |> String.replace(~r/[^0-9A-Z]/, "")

    cond do
      not valido?(cnpj) -> {:error, :invalido}
      dados = em_cache(cnpj) -> {:ok, dados}
      true -> buscar(cnpj)
    end
  end

  @doc "Confere os dígitos verificadores, inclusive no formato alfanumérico de 2026."
  def valido?(cnpj) do
    cnpj =~ ~r/\A[0-9A-Z]{12}[0-9]{2}\z/ and cnpj != String.duplicate("0", 14) and
      digitos(String.slice(cnpj, 0, 12)) == String.slice(cnpj, 12, 2)
  end

  defp digitos(base) do
    d1 = digito(base)
    "#{d1}#{digito("#{base}#{d1}")}"
  end

  defp digito(texto) do
    soma =
      texto
      |> String.to_charlist()
      |> Enum.reverse()
      |> Enum.with_index()
      |> Enum.reduce(0, fn {c, i}, s -> s + (c - ?0) * (rem(i, 8) + 2) end)

    case rem(soma, 11) do
      r when r < 2 -> 0
      r -> 11 - r
    end
  end

  defp em_cache(cnpj) do
    limite =
      DateTime.utc_now(:second) |> DateTime.add(-@validade_h, :hour) |> DateTime.to_iso8601()

    case Repo.one(
           from c in "cnpjs",
             where: c.cnpj == ^cnpj and c.consultado_em > ^limite,
             select: c.dados
         ) do
      nil -> nil
      json -> Jason.decode!(json)
    end
  end

  defp buscar(cnpj) do
    opts =
      [url: @url <> cnpj, receive_timeout: 10_000, max_retries: 1] ++
        Application.get_env(:mesa, :cnpj_req, [])

    case Req.get(opts) do
      {:ok, %{status: 200, body: %{"razao_social" => _} = corpo}} ->
        dados = resumir(cnpj, corpo)

        Repo.insert_all(
          "cnpjs",
          [%{cnpj: cnpj, dados: Jason.encode!(dados), consultado_em: dados["consultado_em"]}],
          on_conflict: {:replace, [:dados, :consultado_em]},
          conflict_target: :cnpj
        )

        {:ok, dados}

      {:ok, %{status: 404}} ->
        {:error, :nao_encontrado}

      _ ->
        {:error, :indisponivel}
    end
  end

  defp resumir(cnpj, c) do
    %{
      "cnpj" => cnpj,
      "razao_social" => c["razao_social"],
      "nome_fantasia" => c["nome_fantasia"],
      "situacao" => c["descricao_situacao_cadastral"],
      "cnae" => c["cnae_fiscal"],
      "cnae_descricao" => c["cnae_fiscal_descricao"],
      "municipio" => c["municipio"],
      "uf" => c["uf"],
      "abertura" => c["data_inicio_atividade"],
      "fonte" => "Receita Federal, via BrasilAPI",
      "consultado_em" => DateTime.to_iso8601(DateTime.utc_now(:second))
    }
  end
end
