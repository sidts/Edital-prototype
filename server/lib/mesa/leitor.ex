defmodule Mesa.Leitor do
  @moduledoc """
  Lê em segundo plano os arquivos recebidos. A fila é o próprio banco (arquivos sem
  leitura), então o que ficou pela metade é retomado quando o servidor volta.
  """
  use GenServer
  import Ecto.Query
  require Logger
  alias Mesa.{Arquivos, Campos, Estandes, Registros, Repo, Texto}

  def start_link(_), do: GenServer.start_link(__MODULE__, nil, name: __MODULE__)

  @doc "Avisa que chegaram arquivos."
  def acordar, do: GenServer.cast(__MODULE__, :ler)

  @impl true
  def init(_), do: {:ok, nil, {:continue, :ler}}

  @impl true
  def handle_continue(:ler, s), do: {:noreply, ler(s)}

  @impl true
  def handle_cast(:ler, s), do: {:noreply, ler(s)}

  defp ler(s) do
    processar()
    s
  end

  @doc "Lê tudo o que está pendente."
  def processar do
    pendentes =
      Repo.all(
        from a in "arquivos",
          where: is_nil(a.leitura),
          order_by: a.id,
          limit: 20,
          select: %{id: a.id, sha256: a.sha256, nome: a.nome}
      )

    if pendentes != [] do
      pendentes
      |> Task.async_stream(&{&1, ler_um(&1)}, max_concurrency: 2, timeout: :infinity)
      |> Enum.each(fn {:ok, {a, leitura}} -> guardar(a, leitura) end)

      {:ok, _} = Repo.transaction(&Estandes.recalcular/0)
      processar()
    end
  end

  defp ler_um(a) do
    case Texto.extrair(Arquivos.destino(a.sha256), a.nome, Arquivos.temp_dir()) do
      {st, paginas} -> paginas |> Campos.ler(a.nome) |> Map.put(:st, to_string(st))
      motivo -> %{st: to_string(motivo), tipo: "outro", estandes: [], campos: %{}}
    end
  rescue
    e ->
      Logger.error("Falha ao ler #{a.id}: #{Exception.message(e)}")
      %{st: "erro", tipo: "outro", estandes: [], campos: %{}}
  end

  defp guardar(a, leitura) do
    {:ok, _} =
      Repo.transaction(fn ->
        Repo.update_all(from(x in "arquivos", where: x.id == ^a.id),
          set: [leitura: Jason.encode!(leitura)]
        )

        # Capturas de consulta não têm registro de documento.
        with %{} = doc <- Registros.buscar("doc:" <> a.id) do
          doc = Map.merge(doc, %{"lei" => leitura.st, "tipo" => leitura.tipo})
          Registros.gravar(encaixar(a.id, doc, leitura.estandes))
        end
      end)
  end

  # Sem estande no nome nem na pasta, vale o número escrito no próprio documento.
  defp encaixar(id, %{"n" => nil, "dup" => false} = doc, [n]) do
    pend = Registros.buscar("pend:" <> id)
    file = Registros.buscar("file:" <> id)

    %{
      ("doc:" <> id) => Map.put(doc, "n", n),
      ("log:" <> Arquivos.novo_id()) => %{
        l: [
          Arquivos.agora(),
          "Sistema",
          "#{doc["nm"]} encaixado no estande #{n}, citado no documento"
        ]
      }
    }
    |> Map.merge(if pend, do: %{("pend:" <> id) => nil}, else: %{})
    |> Map.merge(
      if file,
        do: %{("file:" <> id) => Map.merge(file, %{"st" => "ok", "dest" => "Estande #{n}"})},
        else: %{}
    )
  end

  defp encaixar(id, doc, _), do: %{("doc:" <> id) => doc}
end
