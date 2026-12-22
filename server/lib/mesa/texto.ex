defmodule Mesa.Texto do
  @moduledoc """
  Tira o texto de um arquivo, em páginas. Usa `pdftotext` para PDF e `tesseract`
  (OCR) para imagem e PDF escaneado.

  Os arquivos não são confiáveis: os programas rodam com limite de tempo e de
  memória, e recebem só caminhos gerados por nós.
  """
  @paginas 20
  @paginas_ocr 3
  @max_texto 1_000_000

  @doc "Devolve `{:ok | :ocr, [pagina]}`, `:vazio`, `:nao_suportado` ou `:erro`."
  def extrair(path, nome, temp_dir) do
    case nome |> Path.extname() |> String.downcase() do
      ".pdf" -> pdf(path, temp_dir)
      e when e in ~w(.png .jpg .jpeg) -> ocr([path])
      ".docx" -> docx(path, temp_dir)
      ".txt" -> path |> File.open!([:read, :binary], &IO.binread(&1, @max_texto)) |> texto()
      _ -> :nao_suportado
    end
  end

  defp pdf(path, temp_dir) do
    case rodar("pdftotext", ~w(-layout -enc UTF-8 -l #{@paginas}) ++ [path, "-"]) do
      {:ok, saida} ->
        if legivel?(saida), do: texto(saida), else: pdf_escaneado(path, temp_dir)

      :erro ->
        :erro
    end
  end

  defp pdf_escaneado(path, temp_dir) do
    base = Path.join(temp_dir, "ocr-" <> Base.encode16(:crypto.strong_rand_bytes(8)))
    args = ~w(-r 200 -scale-to 2400 -gray -png -l #{@paginas_ocr}) ++ [path, base]

    try do
      case rodar("pdftoppm", args) do
        {:ok, _} -> (base <> "*.png") |> Path.wildcard() |> Enum.sort() |> ocr()
        :erro -> :erro
      end
    after
      (base <> "*") |> Path.wildcard() |> Enum.each(&File.rm/1)
    end
  end

  defp ocr([]), do: :vazio

  defp ocr(imagens) do
    paginas = Enum.map(imagens, &rodar("tesseract", [&1, "stdout", "-l", "por", "--psm", "3"]))

    cond do
      Enum.all?(paginas, &(&1 == :erro)) ->
        :erro

      Enum.any?(paginas, &match?({:ok, t} when is_binary(t), &1)) ->
        lidas = Enum.map(paginas, fn p -> if p == :erro, do: "", else: elem(p, 1) end)
        if lidas |> Enum.join() |> legivel?(), do: {:ocr, lidas}, else: :vazio
    end
  end

  defp docx(path, temp_dir) do
    case Mesa.Zip.ler(path, "word/document.xml", temp_dir, 20_000_000) do
      {:ok, xml} ->
        xml
        |> String.replace(~r{</w:p>|<w:br[^>]*/>}, "\n")
        |> String.replace(~r{<w:tab[^>]*/>}, "  ")
        |> String.replace(~r{<[^>]*>}, "")
        |> String.replace("&lt;", "<")
        |> String.replace("&gt;", ">")
        |> String.replace("&quot;", "\"")
        |> String.replace("&apos;", "'")
        |> String.replace("&amp;", "&")
        |> texto()

      {:error, _} ->
        :erro
    end
  end

  defp texto(bin) when is_binary(bin) do
    bin = if String.valid?(bin), do: bin, else: :unicode.characters_to_binary(bin, :latin1)
    bin = String.slice(bin, 0, @max_texto)
    if legivel?(bin), do: {:ok, String.split(bin, "\f")}, else: :vazio
  end

  defp texto(_), do: :vazio

  defp legivel?(t), do: length(Regex.scan(~r/[\p{L}\d]/u, String.slice(t, 0, 5_000))) >= 15

  defp rodar(programa, args) do
    args = ~w(60 prlimit --as=1500000000 #{programa}) ++ args

    case System.cmd("timeout", args, env: [{"OMP_THREAD_LIMIT", "1"}], stderr_to_stdout: false) do
      {saida, 0} -> {:ok, String.replace_invalid(saida)}
      _ -> :erro
    end
  rescue
    ErlangError -> :erro
  end
end
