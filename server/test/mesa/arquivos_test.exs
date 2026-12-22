defmodule Mesa.ArquivosTest do
  use ExUnit.Case, async: true
  alias Mesa.{Arquivos, Cnpj, Zip}

  @moduletag :tmp_dir

  test "encontra o estande pela pasta e pelo nome" do
    assert Arquivos.estande("Expositores/Estande 114/planta.pdf") == 114
    assert Arquivos.estande("Upload/est_105_rrt.pdf") == 105
    assert Arquivos.estande("Upload/planta_120.pdf") == 120
    assert Arquivos.estande("Estande 114/copia_da_120.pdf") == 114
    assert Arquivos.estande("Upload/IMG_20271140.jpg") == nil
    assert Arquivos.estande("Upload/teste 114x.pdf") == 114
    assert Arquivos.estande("Upload/planta_999.pdf") == nil
  end

  test "valida CNPJ numérico e alfanumérico" do
    assert Cnpj.valido?("00000000000191")
    assert Cnpj.valido?("12ABC34501DE35")
    refute Cnpj.valido?("00000000000192")
    refute Cnpj.valido?("00000000000000")
    refute Cnpj.valido?("123")
  end

  defp zip(dir, itens) do
    path = Path.join(dir, "t.zip")
    {:ok, _} = :zip.create(String.to_charlist(path), for({n, c} <- itens, do: {~c"#{n}", c}))
    path
  end

  test "abre o ZIP e devolve o conteúdo exato", %{tmp_dir: dir} do
    grande = :crypto.strong_rand_bytes(200_000)
    path = zip(dir, [{"a/1.txt", "oi"}, {"b.bin", grande}, {"__MACOSX/x", "lixo"}, {"v.txt", ""}])
    assert {:ok, itens} = Zip.abrir(path, dir, bytes: 1_000_000, arquivos: 10)
    assert Enum.map(itens, & &1.caminho) == ["a/1.txt", "b.bin", "v.txt"]
    b = Enum.at(itens, 1)
    assert File.read!(b.tmp) == grande
    assert b.sha256 == Base.encode16(:crypto.hash(:sha256, grande), case: :lower)
  end

  test "para no limite e não deixa sobras", %{tmp_dir: dir} do
    path = zip(dir, [{"a", "oi"}, {"bomba", String.duplicate("0", 5_000_000)}])
    assert {:error, msg} = Zip.abrir(path, dir, bytes: 1_000_000, arquivos: 10)
    assert msg =~ "limite"
    assert File.ls!(dir) == ["t.zip"]
    assert {:error, _} = Zip.abrir(path, dir, bytes: 9_000_000, arquivos: 1)
  end

  test "recusa ZIP inválido ou corrompido", %{tmp_dir: dir} do
    falso = Path.join(dir, "f.zip")
    File.write!(falso, "não é zip")
    assert {:error, _} = Zip.abrir(falso, dir, bytes: 1000, arquivos: 10)

    # .arc é guardado sem compactar: só o CRC revela a troca.
    path = zip(dir, [{"a.arc", "conteudo-original"}])
    assert File.read!(path) =~ "original"
    File.write!(path, String.replace(File.read!(path), "original", "alterado"))
    assert {:error, _} = Zip.abrir(path, dir, bytes: 1_000_000, arquivos: 10)
  end
end
