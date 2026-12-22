defmodule Mesa.LeituraTest do
  use ExUnit.Case, async: true
  alias Mesa.{Campos, Regras, Texto}

  @moduletag :tmp_dir

  @planta """
  PLANTA BAIXA
  PROJETO: Estande 114        ESCALA 1:50
  AUTOR: Arq. Marina d'Ávila   REGISTRO: CAU A12345-6
  EXPOSITOR: Casa Aurora
  """
  @rrt """
  REGISTRO DE RESPONSABILIDADE TÉCNICA
  RRT nº: SI1234567I00CT001
  Responsável técnico: Marina D'Avila
  Registro: CAU A12345-6
  Atividade: Projeto arquitetônico
  Local: Estande 114
  """
  @termo "TERMO DE RESPONSABILIDADE\nMontadora: Forma Expo - CNPJ: 00.000.000/0001-11\n"

  defp doc(texto, nome \\ "x.pdf", st \\ "ok") do
    leitura = [texto] |> Campos.ler(nome) |> Map.put(:st, st)
    %{id: nome, nm: nome, leitura: leitura |> Jason.encode!() |> Jason.decode!()}
  end

  defp chaves(docs), do: Regras.analisar(114, docs).alertas |> Enum.map(&{&1.k, &1.sev})

  test "acha os campos com trecho e página" do
    l = Campos.ler(["capa", @planta], "a.pdf")
    assert l.tipo == "planta"
    assert l.estandes == [114]
    assert %{v: "Marina d'Ávila", pag: 2, trecho: t} = l.campos.autor
    assert t =~ "AUTOR: Arq."
    assert l.campos.registro.v == "A12345-6"
    assert l.campos.expositor.v == "Casa Aurora"

    t = Campos.ler([@termo], "a.docx")
    assert t.tipo == "termo"
    assert t.campos.montadora.v == "Forma Expo"
    assert t.campos.cnpj.v == "00.000.000/0001-11"

    r = Campos.ler([@rrt], "a.pdf")
    assert r.tipo == "rrt"
    assert r.campos.rrt.v == "SI1234567I00CT001"
    assert r.campos.atividade.v == "Projeto arquitetônico"
  end

  test "texto qualquer não vira campo" do
    l = Campos.ler(["Ligar para a organizadora às 10h sobre o parte 3."], "notas.txt")
    assert l.tipo == "outro"
    assert l.campos == %{}
    assert l.estandes == []
  end

  test "documentação completa não gera alerta" do
    assert chaves([doc(@planta), doc(@rrt), doc(@termo)]) == []
  end

  test "cada regra aponta o seu problema" do
    assert chaves([doc(@planta)]) == [{"rrt", "cri"}]
    assert chaves([doc(@planta), doc("", "foto.jpg", "vazio")]) == [{"rrt", "duv"}]
    execucao = String.replace(@rrt, "Projeto arquitetônico", "Execução de obra")
    assert chaves([doc(@planta), doc(execucao)]) == [{"atividade", "duv"}]
    assert chaves([doc(@planta), doc(String.replace(@rrt, "114", "115"))]) == [{"estande", "duv"}]

    assert chaves([doc(@planta), doc(String.replace(@rrt, "A12345-6", "A99999-9"))]) ==
             [{"profissional", "duv"}]

    assert chaves([doc(@termo)]) == [{"responsavel", "cri"}]
    sem_numero = String.replace(@planta, "REGISTRO: CAU A12345-6", "")
    assert {"registro", "duv"} in chaves([doc(sem_numero)])
  end

  test "a evidência cita o trecho e o arquivo" do
    %{alertas: [a]} = Regras.analisar(114, [doc(@planta, "planta_114.pdf")])
    assert a.ev =~ "Marina d'Ávila"
    assert a.ev =~ "planta_114.pdf, p. 1"
  end

  test "lê DOCX e TXT antigo, e recusa o que não conhece", %{tmp_dir: dir} do
    docx = Path.join(dir, "t.docx")
    xml = "<w:p><w:t>Montadora: Pão &amp; Cia</w:t></w:p><w:p><w:t>CNPJ: 1</w:t></w:p>"
    {:ok, _} = :zip.create(String.to_charlist(docx), [{~c"word/document.xml", xml}])
    assert {:ok, [t]} = Texto.extrair(docx, "t.docx", dir)
    assert t =~ "Montadora: Pão & Cia\n"

    latin = Path.join(dir, "l.txt")
    File.write!(latin, :unicode.characters_to_binary("Anotação de responsável", :utf8, :latin1))
    assert {:ok, ["Anotação de responsável"]} = Texto.extrair(latin, "l.txt", dir)
    assert Texto.extrair(latin, "l.xls", dir) == :nao_suportado
    assert Texto.extrair(latin, "l.docx", dir) == :erro
  end
end
