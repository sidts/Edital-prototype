defmodule Mesa.Campos do
  @moduledoc """
  Acha no texto os dados que interessam à fiscalização, por regras fixas (sem IA).
  Cada campo guarda o trecho e a página de onde saiu, para servir de evidência.
  """
  @estandes 101..140
  @rotulo_autor "(?:autora?(?: do projeto)?|respons[aá]vel t[eé]cnic[oa]|profissional)"

  def ler(paginas, nome) do
    todo = Enum.join(paginas, "\n")

    %{
      tipo: tipo(todo, nome),
      estandes: estandes(todo),
      campos:
        %{
          autor: rotulado(paginas, @rotulo_autor),
          registro:
            achar(paginas, ~r/\bCAU\b[^\n]{0,20}?\b(A\s?\d{4,6}-\d)\b/iu) ||
              achar(paginas, ~r/\b(A\d{4,6}-\d)\b/u) ||
              achar(paginas, ~r/\b(CREA[ \/-]*(?:[A-Z]{2})?[^\w\n]*(?:n[ºo°.]*\s*)?\d{6,12})\b/iu),
          montadora: rotulado(paginas, "(?:empresa )?montadora(?: respons[aá]vel)?"),
          expositor: rotulado(paginas, "expositora?"),
          cnpj: achar(paginas, ~r/\b([0-9A-Z]{2}\.[0-9A-Z]{3}\.[0-9A-Z]{3}\/[0-9A-Z]{4}-\d{2})/u),
          rrt:
            achar(paginas, ~r/\b(SI\d{5,}[A-Z0-9]*)\b/u) ||
              achar(paginas, ~r/\b(?:RRT|ART)\s*n[ºo°.]*\s*:?\s*([A-Z0-9][\w.-]{4,})/iu),
          atividade: rotulado(paginas, "(?:atividade|modalidade)(?: t[eé]cnica)?")
        }
        |> Map.reject(fn {_, v} -> is_nil(v) end)
    }
  end

  defp tipo(texto, nome) do
    titulo = texto |> String.trim() |> String.slice(0, 300)
    pelo_texto(titulo) || pelo_nome(nome) || pelo_texto(texto) || "outro"
  end

  defp pelo_texto(t) do
    cond do
      t =~ ~r/registro de responsabilidade t[eé]cnica/iu -> "rrt"
      t =~ ~r/anota[cç][aã]o de responsabilidade t[eé]cnica/iu -> "art"
      t =~ ~r/termo de responsabilidade/iu -> "termo"
      t =~ ~r/planta baixa|\bprancha\b|\bescala\s*:?\s*1\s*[:\/]/iu -> "planta"
      true -> nil
    end
  end

  defp pelo_nome(nome) do
    n = String.downcase(nome)

    cond do
      n =~ ~r/(?<!\p{L})rrt(?!\p{L})/u -> "rrt"
      n =~ ~r/(?<!\p{L})art(?!\p{L})/u -> "art"
      n =~ "termo" -> "termo"
      n =~ ~r/planta|prancha/ -> "planta"
      true -> nil
    end
  end

  defp estandes(texto) do
    ~r/\b(?:estande|stand)\s*(?:n[ºo°.]*\s*)?:?\s*(\d{3})(?!\d)/iu
    |> Regex.scan(texto)
    |> Enum.map(fn [_, n] -> String.to_integer(n) end)
    |> Enum.filter(&(&1 in @estandes))
    |> Enum.uniq()
  end

  # "Rótulo: valor", parando em outra coluna ou em outro dado na mesma linha.
  defp rotulado(paginas, rotulo) do
    case achar(paginas, Regex.compile!("(?<!\\p{L})#{rotulo}\\s*:\\s*([^\\n]{2,120})", "iu")) do
      nil ->
        nil

      campo ->
        valor =
          campo.v
          |> String.split(~r/\s{3,}|\s*[·|;]\s*|\s+[-–]\s+|,?\s+(?=(?:CAU|CREA|CPF|CNPJ|RRT)\b)/u)
          |> hd()
          |> String.replace(~r/\A(?:arq(?:uitet[oa])?|eng(?:enheir[oa])?)\b\.?\s*/iu, "")
          |> String.trim(" .,:_-")

        if valor =~ ~r/\p{L}{2}/u, do: %{campo | v: valor}
    end
  end

  defp achar(paginas, regex) do
    paginas
    |> Enum.with_index(1)
    |> Enum.find_value(fn {pagina, numero} ->
      with [{ini, _} | _] = m <- Regex.run(regex, pagina, return: :index) do
        {i, t} = List.last(m)
        %{v: pagina |> binary_part(i, t) |> limpar(), trecho: linha(pagina, ini), pag: numero}
      end
    end)
  end

  defp linha(pagina, pos) do
    antes = pagina |> binary_part(0, pos) |> String.split("\n") |> List.last()
    depois = pagina |> binary_part(pos, byte_size(pagina) - pos) |> String.split("\n") |> hd()
    (antes <> depois) |> limpar() |> String.slice(0, 200)
  end

  defp limpar(t), do: t |> String.trim() |> String.replace(~r/[ \t]{2,}/, "   ")
end
