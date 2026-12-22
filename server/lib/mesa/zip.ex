defmodule Mesa.Zip do
  @moduledoc """
  Leitura de ZIP não confiável. Os nomes internos nunca viram caminho no disco e
  o limite de tamanho vale para os bytes realmente descompactados, não para o
  que o cabeçalho declara.
  """
  @bloco 65_536
  @ignorar ~r{(^|/)(__MACOSX/|\.DS_Store$|Thumbs\.db$|desktop\.ini$)}i

  def abrir(path, temp_dir, limites) do
    with {:ok, entradas} <- listar(path),
         :ok <- conferir_quantidade(entradas, limites[:arquivos]) do
      extrair(path, entradas, temp_dir, limites[:bytes])
    end
  end

  @doc "Lê um único arquivo de dentro do ZIP para a memória."
  def ler(path, nome, temp_dir, limite) do
    with {:ok, entradas} <- listar(path),
         {_, _, _} = entrada <- List.keyfind(entradas, nome, 0, {:error, "não encontrado"}),
         {:ok, [%{tmp: tmp}]} <- extrair(path, [entrada], temp_dir, limite) do
      conteudo = File.read!(tmp)
      File.rm!(tmp)
      {:ok, conteudo}
    end
  end

  defp listar(path) do
    case :zip.list_dir(String.to_charlist(path)) do
      {:ok, lista} ->
        {:ok,
         for {:zip_file, nome, _info, _coment, offset, tam} <- lista,
             caminho = nome |> texto() |> String.replace("\\", "/"),
             not String.ends_with?(caminho, "/"),
             not (caminho =~ @ignorar) do
           {String.slice(caminho, 0, 500), offset, tam}
         end}

      {:error, _} ->
        {:error, "o ZIP não pôde ser lido"}
    end
  end

  defp texto(nome) do
    case :unicode.characters_to_binary(nome) do
      t when is_binary(t) -> t
      _ -> "arquivo_sem_nome"
    end
  end

  defp conferir_quantidade([], _), do: {:error, "o ZIP está vazio"}

  defp conferir_quantidade(e, max) when length(e) > max,
    do: {:error, "o ZIP tem mais de #{max} arquivos"}

  defp conferir_quantidade(_, _), do: :ok

  defp extrair(path, entradas, temp_dir, limite) do
    File.open!(path, [:read, :binary, :raw], fn zip ->
      Enum.reduce_while(entradas, {[], limite}, fn {caminho, offset, tam}, {feitos, resta} ->
        tmp = Path.join(temp_dir, "zip-" <> Base.encode16(:crypto.strong_rand_bytes(8)))

        try do
          {sha, tamanho} = extrair_um(zip, offset, tam, tmp, resta)
          item = %{tmp: tmp, sha256: sha, tamanho: tamanho, caminho: caminho}
          {:cont, {[item | feitos], resta - tamanho}}
        catch
          motivo -> parar(motivo, tmp, feitos)
          :error, _ -> parar("o ZIP está corrompido (#{caminho})", tmp, feitos)
        end
      end)
    end)
    |> case do
      {:error, msg} -> {:error, msg}
      {feitos, _} -> {:ok, Enum.reverse(feitos)}
    end
  end

  defp parar(msg, tmp, feitos) do
    Enum.each([tmp | Enum.map(feitos, & &1.tmp)], &File.rm/1)
    {:halt, {:error, msg}}
  end

  defp extrair_um(zip, offset, tam, tmp, limite) do
    {:ok,
     <<"PK", 3, 4, _versao::16, flags::little-16, metodo::little-16, _::32, crc::little-32, _::64,
       n::little-16, m::little-16>>} = :file.pread(zip, offset, 30)

    if Bitwise.band(flags, 1) == 1, do: throw("o ZIP tem senha")
    if metodo not in [0, 8], do: throw("o ZIP usa uma compactação não suportada")

    File.open!(tmp, [:write, :binary, :raw], fn saida ->
      acc = {:crypto.hash_init(:sha256), 0, 0}
      emitir = &escrever(&1, &2, saida, limite)
      {hash, total, crc_lido} = ler(metodo, zip, offset + 30 + n + m, tam, acc, emitir)

      if crc_lido != crc_esperado(zip, flags, crc, offset + 30 + n + m + tam),
        do: throw("o ZIP está corrompido")

      {hash |> :crypto.hash_final() |> Base.encode16(case: :lower), total}
    end)
  end

  # Com o bit 3 ligado, o CRC vem logo depois dos dados, com ou sem assinatura.
  defp crc_esperado(_zip, flags, crc, _fim) when Bitwise.band(flags, 8) == 0, do: crc

  defp crc_esperado(zip, _flags, _crc, fim) do
    case :file.pread(zip, fim, 8) do
      {:ok, <<"PK", 7, 8, crc::little-32>>} -> crc
      {:ok, <<crc::little-32, _::binary>>} -> crc
    end
  end

  defp ler(0, zip, pos, tam, acc, emitir), do: blocos(zip, pos, tam, acc, emitir)

  defp ler(8, zip, pos, tam, acc, emitir) do
    z = :zlib.open()

    try do
      :ok = :zlib.inflateInit(z, -15)
      acc = blocos(zip, pos, tam, acc, &inflar(z, :zlib.safeInflate(z, &1), &2, emitir))
      # Falha se o conteúdo terminou antes da hora.
      :ok = :zlib.inflateEnd(z)
      acc
    after
      :zlib.close(z)
    end
  end

  defp inflar(z, {:continue, dados}, acc, emitir),
    do: inflar(z, :zlib.safeInflate(z, []), emitir.(dados, acc), emitir)

  defp inflar(_z, {:finished, dados}, acc, emitir), do: emitir.(dados, acc)

  defp blocos(_zip, _pos, 0, acc, _fun), do: acc

  defp blocos(zip, pos, resta, acc, fun) do
    {:ok, dados} = :file.pread(zip, pos, min(resta, @bloco))
    lido = byte_size(dados)
    blocos(zip, pos + lido, resta - lido, fun.(dados, acc), fun)
  end

  defp escrever(dados, {hash, total, crc}, saida, limite) do
    total = total + IO.iodata_length(dados)
    if total > limite, do: throw("o ZIP descompactado passa do limite de tamanho")
    :ok = :file.write(saida, dados)
    {:crypto.hash_update(hash, dados), total, :erlang.crc32(crc, dados)}
  end
end
