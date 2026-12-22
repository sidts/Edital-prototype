defmodule Mesa.Arquivos do
  @moduledoc """
  Recebimento de arquivos: guarda no disco pelo SHA-256, abre ZIP, marca
  duplicados e encaixa no estande pelo número no caminho ou no nome.
  """
  import Ecto.Query
  alias Mesa.{Leitor, Registros, Repo, Zip}

  @estandes 101..140

  @doc "Recebe uma lista de `%{path, nome, caminho}` e grava tudo de uma vez."
  def receber(envios, quem) do
    preparados = Enum.map(envios, &preparar/1)

    {:ok, resumo} =
      Repo.transaction(fn ->
        {mudancas, resumo} =
          Enum.reduce(
            preparados,
            {%{}, %{recebidos: 0, duplicados: 0, pendentes: 0, erros: [], ids: []}},
            fn
              {:erro, nome, msg}, {m, r} -> {m, %{r | erros: r.erros ++ ["#{nome}: #{msg}"]}}
              {tipo, envio, itens}, acc -> registrar(tipo, envio, itens, quem, acc)
            end
          )

        if mudancas != %{}, do: Registros.gravar(mudancas)
        resumo
      end)

    Leitor.acordar()
    resumo
  end

  @doc "Guarda a captura de uma consulta assistida, sem passar pela triagem."
  def guardar_captura(envio, quem) do
    item = guardar(envio.path, envio.nome, envio.caminho)
    {:ok, id} = Repo.transaction(fn -> item |> inserir(quem) |> elem(0) end)
    id
  end

  def buscar(id) do
    from(a in "arquivos", where: a.id == ^id, select: %{nome: a.nome, sha256: a.sha256})
    |> Repo.one()
    |> case do
      nil -> nil
      a -> Map.put(a, :path, destino(a.sha256))
    end
  end

  @doc "Número do estande indicado pelo caminho, ou nil."
  def estande(caminho) do
    pelo_nome = Regex.scan(~r/(?<!\d)(\d{3})(?!\d)/, Path.basename(caminho))

    pela_pasta =
      Regex.scan(~r/(?<!\p{L})est(?:ande)?[ ._-]*(?:n[ºo°]?[ ._-]*)?(\d{3})(?!\d)/iu, caminho)

    (Enum.reverse(pela_pasta) ++ pelo_nome)
    |> Enum.map(fn [_, n] -> String.to_integer(n) end)
    |> Enum.find(&(&1 in @estandes))
  end

  # --- disco (fora da transação) ---

  defp preparar(%{path: path, nome: nome, caminho: caminho} = envio) do
    if tipo(nome) == "zip" do
      case Zip.abrir(path, temp_dir(), limites()) do
        {:ok, itens} ->
          {:zip, envio, Enum.map(itens, &mover(&1.tmp, &1.sha256, &1.tamanho, &1.caminho))}

        {:error, msg} ->
          {:erro, nome, msg}
      end
    else
      {:avulso, envio, [guardar(path, nome, caminho)]}
    end
  end

  defp guardar(path, _nome, caminho) do
    tmp = Path.join(temp_dir(), "envio-" <> aleatorio())
    File.cp!(path, tmp)

    sha =
      tmp
      |> File.stream!(65_536)
      |> Enum.reduce(:crypto.hash_init(:sha256), &:crypto.hash_update(&2, &1))
      |> :crypto.hash_final()
      |> Base.encode16(case: :lower)

    mover(tmp, sha, File.stat!(tmp).size, caminho)
  end

  defp mover(tmp, sha, tamanho, caminho) do
    File.mkdir_p!(Path.dirname(destino(sha)))
    File.rename!(tmp, destino(sha))
    %{sha256: sha, tamanho: tamanho, caminho: caminho, nome: Path.basename(caminho)}
  end

  defp dir, do: Application.fetch_env!(:mesa, :uploads_dir)
  def destino(sha), do: Path.join([dir(), String.slice(sha, 0, 2), sha])

  def temp_dir do
    tmp = Path.join(dir(), "tmp")
    File.mkdir_p!(tmp)
    tmp
  end

  defp limites do
    [
      bytes: Application.fetch_env!(:mesa, :limite_zip_aberto),
      arquivos: Application.fetch_env!(:mesa, :limite_zip_arquivos)
    ]
  end

  # --- banco ---

  defp registrar(tipo, envio, itens, quem, {mudancas, resumo}) do
    docs = Enum.map(itens, &documento(&1, quem))
    dups = Enum.count(docs, & &1.dup)
    pends = Enum.filter(docs, &(is_nil(&1.n) and not &1.dup))
    total = length(docs)
    q = %{rec: total, uni: total - dups, dup: dups}

    {id, arquivo, msg} =
      case {tipo, docs} do
        {:avulso, [d]} ->
          {st, dest} =
            cond do
              d.dup -> {"ok", "Duplicado"}
              d.n -> {"ok", "Estande #{d.n}"}
              true -> {"pend", "Sem estande"}
            end

          {d.id, %{nm: d.nm, sub: d.path <> " · " <> tamanho(d.tam), st: st, dest: dest},
           "Recebido #{d.nm} · #{String.downcase(dest)}"}

        {:zip, _} ->
          contagem = "#{total} arquivos · #{dups} duplicados · #{length(pends)} sem estande"

          {novo_id(),
           %{
             nm: envio.nome,
             sub: "ZIP · #{tamanho(File.stat!(envio.path).size)} · #{total} arquivos",
             st: "ok",
             dest: "Processado"
           }, "Recebido ZIP #{envio.nome}: #{contagem}"}
      end

    novas =
      Map.new(docs, &{"doc:" <> &1.id, Map.delete(&1, :id)})
      |> Map.merge(
        Map.new(pends, fn d ->
          {"pend:" <> d.id, %{nm: d.nm, path: d.path, k: tipo(d.nm), sug: nil, arq: d.id}}
        end)
      )
      |> Map.put("file:" <> id, Map.merge(arquivo, %{k: tipo(arquivo.nm), q: q}))
      |> Map.put("log:" <> novo_id(), %{l: [agora(), quem, msg]})

    {Map.merge(mudancas, novas),
     %{
       resumo
       | recebidos: resumo.recebidos + total,
         duplicados: resumo.duplicados + dups,
         pendentes: resumo.pendentes + length(pends),
         ids: resumo.ids ++ Enum.map(docs, & &1.id)
     }}
  end

  defp documento(item, quem) do
    {id, original} = inserir(item, quem)

    %{
      id: id,
      nm: item.nome,
      path: item.caminho,
      tam: item.tamanho,
      n: estande(item.caminho),
      dup: original != nil,
      lei: "lendo",
      keep: original
    }
  end

  defp inserir(item, quem) do
    original =
      Repo.one(
        from a in "arquivos",
          where: a.sha256 == ^item.sha256,
          order_by: a.id,
          limit: 1,
          select: a.caminho
      )

    id = novo_id()

    Repo.insert_all("arquivos", [
      Map.merge(item, %{
        id: id,
        quem: quem,
        inserted_at: DateTime.to_iso8601(DateTime.utc_now(:second))
      })
    ])

    {id, original}
  end

  # Mesmo formato do frontend: tempo em base 36 na frente, para ordenar por chegada.
  def novo_id do
    seq = rem(System.unique_integer([:positive, :monotonic]), 1_000_000)
    ms = System.system_time(:millisecond) |> Integer.to_string(36) |> String.downcase()
    "#{ms}-#{String.pad_leading(to_string(seq), 6, "0")}-#{aleatorio()}"
  end

  defp aleatorio, do: Base.encode16(:crypto.strong_rand_bytes(4), case: :lower)

  # Brasília, sem horário de verão.
  def agora do
    DateTime.utc_now() |> DateTime.add(-3, :hour) |> Calendar.strftime("%d/%m, %H:%M")
  end

  defp tamanho(b) when b >= 1_000_000,
    do: String.replace("#{Float.round(b / 1_000_000, 1)} MB", ".", ",")

  defp tamanho(b), do: "#{max(1, round(b / 1000))} KB"

  defp tipo(nome) do
    case nome |> Path.extname() |> String.downcase() do
      ".zip" -> "zip"
      e when e in ~w(.jpg .jpeg .png) -> "img"
      ".pdf" -> "pdf"
      e when e in ~w(.doc .docx) -> "doc"
      _ -> "txt"
    end
  end
end
