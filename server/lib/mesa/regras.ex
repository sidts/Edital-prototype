defmodule Mesa.Regras do
  @moduledoc """
  Aplica as regras de fiscalização ao que foi lido dos arquivos de um estande.

  Só entram as regras que os documentos permitem conferir (1, 4, 5 e 6). As regras
  2 e 3 dependem de consulta ao conselho e ficam para a fiscal.
  """

  @doc "`docs` é a lista de `%{id, nm, leitura}` do estande, com tudo já lido."
  def analisar(n, docs) do
    lidos = Enum.filter(docs, &(&1.leitura["st"] in ~w(ok ocr)))
    ilegiveis = Enum.reject(docs, &(&1.leitura["st"] in ~w(ok ocr)))
    por = fn tipos -> Enum.filter(lidos, &(&1.leitura["tipo"] in tipos)) end
    plantas = por.(["planta"])
    rrts = por.(["rrt", "art"])
    # A autoria vale primeiro pelo que está na planta.
    ordem = plantas ++ rrts ++ (lidos -- (plantas ++ rrts))

    campos =
      for {chave, rotulo, fontes} <- [
            {"autor", "Autor do projeto", ordem},
            {"registro", "Nº de registro", ordem},
            {"montadora", "Montadora", por.(["termo"]) ++ ordem},
            {"cnpj", "CNPJ", por.(["termo"]) ++ ordem},
            {"expositor", "Expositor", ordem},
            {"rrt", "RRT ou ART", rrts},
            {"atividade", "Atividade do RRT", rrts}
          ],
          campo = campo(fontes, chave),
          do: Map.merge(campo, %{k: chave, rotulo: rotulo})

    alertas =
      [
        sem_rrt(plantas, rrts, docs, ilegiveis),
        atividade(rrts),
        outro_estande(n, rrts),
        outro_profissional(plantas, rrts),
        sem_responsavel(ordem, docs, ilegiveis),
        sem_registro(ordem)
      ]
      |> Enum.reject(&is_nil/1)

    %{campos: campos, alertas: alertas, lidos: length(lidos), ilegiveis: length(ilegiveis)}
  end

  defp sem_rrt([], _, _, _), do: nil
  defp sem_rrt(_, [_ | _], _, _), do: nil

  defp sem_rrt([p | _], [], docs, ilegiveis) do
    autor = campo([p], "autor")
    base = if autor, do: cita(autor), else: "Há uma planta (#{p.nm})."

    alerta(
      "rrt",
      1,
      gravidade(ilegiveis),
      "Projeto sem RRT de projeto",
      "#{base} Nenhum RRT ou ART entre #{quantos(docs)} do estande.#{ressalva(ilegiveis)}"
    )
  end

  defp atividade([]), do: nil

  defp atividade(rrts) do
    atividades = Enum.map(rrts, &campo([&1], "atividade"))

    cond do
      Enum.any?(atividades, &(&1 && &1.v =~ ~r/projeto/iu)) ->
        nil

      a = Enum.find(atividades, & &1) ->
        alerta(
          "atividade",
          4,
          "duv",
          "Atividade do RRT divergente",
          "#{cita(a)} O registro não cita atividade de projeto."
        )

      true ->
        alerta(
          "atividade",
          4,
          "duv",
          "Atividade do RRT não identificada",
          "Não foi possível achar a atividade em #{hd(rrts).nm}. Confira no documento."
        )
    end
  end

  defp outro_estande(n, rrts) do
    case Enum.find(rrts, &(&1.leitura["estandes"] != [] and n not in &1.leitura["estandes"])) do
      nil ->
        nil

      d ->
        alerta(
          "estande",
          4,
          "duv",
          "RRT de outro estande",
          "#{d.nm} cita o estande #{Enum.join(d.leitura["estandes"], ", ")}, mas está entre os arquivos do #{n}."
        )
    end
  end

  defp outro_profissional(plantas, rrts) do
    pares =
      for chave <- ~w(registro autor),
          a = campo(plantas, chave),
          b = campo(rrts, chave),
          do: {a, b, chave(a.v) == chave(b.v)}

    # O número de registro decide; o nome só conta quando falta o número.
    case pares do
      [{a, b, false} | _] ->
        alerta(
          "profissional",
          4,
          "duv",
          "RRT de outro profissional",
          "Planta: #{cita(a)} RRT: #{cita(b)}"
        )

      _ ->
        nil
    end
  end

  defp sem_responsavel(ordem, docs, ilegiveis) do
    unless campo(ordem, "autor") || campo(ordem, "registro") do
      alerta(
        "responsavel",
        5,
        gravidade(ilegiveis),
        "Estande sem responsável técnico",
        "Nenhum nome de autor ou número de registro em #{quantos(docs)} do estande.#{ressalva(ilegiveis)}"
      )
    end
  end

  defp sem_registro(ordem) do
    autor = campo(ordem, "autor")

    if autor && !campo(ordem, "registro") do
      alerta(
        "registro",
        6,
        "duv",
        "Responsável sem número de registro",
        "#{cita(autor)} Nenhum documento do estande traz número do CAU ou do CREA."
      )
    end
  end

  defp campo(docs, chave) do
    Enum.find_value(docs, fn d ->
      with %{} = c <- d.leitura["campos"][chave] do
        %{
          v: c["v"],
          trecho: c["trecho"],
          pag: c["pag"],
          doc: d.nm,
          arq: d.id,
          ocr: d.leitura["st"] == "ocr"
        }
      end
    end)
  end

  defp alerta(chave, regra, gravidade, titulo, ev),
    do: %{k: chave, rule: regra, sev: gravidade, tit: titulo, ev: ev}

  defp cita(c), do: "“#{c.trecho}” (#{c.doc}, p. #{c.pag})."

  # Com arquivo que não deu para ler, a falta de um documento não é certeza.
  defp gravidade([]), do: "cri"
  defp gravidade(_), do: "duv"

  defp ressalva([]), do: ""
  defp ressalva(l), do: " Atenção: não foi possível ler #{Enum.map_join(l, ", ", & &1.nm)}."

  defp quantos([_]), do: "1 arquivo"
  defp quantos(d), do: "#{length(d)} arquivos"

  defp chave(t),
    do:
      t
      |> String.normalize(:nfd)
      |> String.downcase()
      |> String.replace(~r/[^a-z0-9]/, "")
end
