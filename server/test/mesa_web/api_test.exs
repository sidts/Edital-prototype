defmodule MesaWeb.ApiTest do
  use MesaWeb.ConnCase, async: false

  @senha "senha-bem-longa"

  setup %{conn: conn} do
    on_exit(fn -> File.rm_rf!(Application.fetch_env!(:mesa, :uploads_dir)) end)
    {:ok, _} = Mesa.Contas.salvar("ana@exemplo.org", "Ana Teste", @senha)
    anon = put_req_header(conn, "x-mesa", "1")
    entrou = post(anon, "/api/entrar", %{"email" => " ANA@exemplo.org", "senha" => @senha})
    assert json_response(entrou, 200)
    cookie = entrou.resp_cookies["mesa_sessao"]
    assert cookie.http_only
    {:ok, anon: anon, conn: put_req_cookie(anon, "mesa_sessao", cookie.value)}
  end

  defp sinc(conn, corpo) do
    conn
    |> put_req_header("content-type", "application/json")
    |> post("/api/sincronizar", Jason.encode!(corpo))
  end

  defp upload(nome, conteudo) do
    path = Path.join(System.tmp_dir!(), "mesa-#{System.unique_integer([:positive])}")
    File.write!(path, conteudo)
    on_exit(fn -> File.rm(path) end)
    %Plug.Upload{path: path, filename: nome}
  end

  test "um fiscal vê o que o outro gravou, e o histórico não é reescrito", %{conn: conn} do
    r1 = conn |> sinc(%{desde: 0}) |> json_response(200)
    assert r1["mudancas"] == %{}

    m = %{"al:1" => %{status: "aceito"}, "log:a" => %{l: ["x", "y", "z"]}, "pend:1" => nil}
    conn |> sinc(%{epoca: r1["epoca"], desde: 0, mudancas: m}) |> json_response(200)

    conn
    |> sinc(%{desde: 0, mudancas: %{"log:a" => %{l: ["f", "a", "lso"]}}})
    |> json_response(200)

    r2 = conn |> sinc(%{desde: 0}) |> json_response(200)
    assert r2["mudancas"]["al:1"] == %{"status" => "aceito"}
    assert r2["mudancas"]["log:a"] == %{"l" => ["x", "Ana Teste", "z"]}
    assert Map.fetch!(r2["mudancas"], "pend:1") == nil
    assert (conn |> sinc(%{desde: r2["rev"]}) |> json_response(200))["mudancas"] == %{}
  end

  test "recusa chaves inválidas e apagar histórico", %{conn: conn} do
    for m <- [
          %{"_epoca" => %{}},
          %{"x:1" => %{}},
          %{"log:a" => nil},
          %{"log:a" => %{l: [1]}},
          %{"al:1" => "txt"},
          [1]
        ] do
      assert conn |> sinc(%{desde: 0, mudancas: m}) |> json_response(422)
    end
  end

  test "envia avulso e ZIP, encaixa, marca duplicado e baixa", %{conn: conn} do
    r =
      conn
      |> post("/api/arquivos", %{
        "arquivos" => [upload("planta_114.pdf", "AAA"), upload("solto.txt", "BBB")],
        "quem" => "Outra pessoa"
      })
      |> json_response(200)

    assert %{"recebidos" => 2, "duplicados" => 0, "pendentes" => 1, "erros" => []} = r

    {:ok, {_, zip}} =
      :zip.create(~c"m", [{~c"Estande 120/rrt.pdf", "CCC"}, {~c"copia.pdf", "AAA"}], [:memory])

    r =
      conn
      |> post("/api/arquivos", %{"arquivos" => [upload("tudo.zip", zip), upload("r.zip", "x")]})
      |> json_response(200)

    assert %{"recebidos" => 2, "duplicados" => 1, "pendentes" => 0, "erros" => [_]} = r

    m = (conn |> sinc(%{desde: 0}) |> json_response(200))["mudancas"]
    docs = for {"doc:" <> id, d} <- m, do: Map.put(d, "id", id)
    assert %{"n" => 120, "id" => id} = Enum.find(docs, &(&1["nm"] == "rrt.pdf"))
    assert %{"dup" => true, "keep" => k} = Enum.find(docs, &(&1["nm"] == "copia.pdf"))
    assert k == "Upload/planta_114.pdf"
    assert [%{"nm" => "solto.txt"}] = for({"pend:" <> _, p} <- m, do: p)

    baixado = get(conn, "/api/arquivos/#{id}")
    assert response(baixado, 200) == "CCC"
    assert [d] = get_resp_header(baixado, "content-disposition")
    assert d =~ "attachment"
    assert get(conn, "/api/arquivos/nada") |> json_response(404)
  end

  test "lê os arquivos, encaixa pelo conteúdo e refaz a análise ao mudar de estande", %{
    conn: conn
  } do
    planta = "PLANTA BAIXA\nAUTOR: Arq. Ana Lima\nCAU A12345-6\n"

    post(conn, "/api/arquivos", %{
      "arquivos" => [
        upload("final.txt", planta <> "PROJETO: Estande 126"),
        upload("sem_numero.txt", planta)
      ]
    })

    Mesa.Leitor.processar()
    r = conn |> sinc(%{desde: 0}) |> json_response(200)
    m = r["mudancas"]
    assert %{"alertas" => [%{"k" => "rrt"}]} = m["est:126"]
    assert [%{"nm" => "sem_numero.txt"}] = for({"pend:" <> _, %{} = p} <- m, do: p)

    {k, doc} = Enum.find(m, fn {k, v} -> k =~ "doc:" and v["nm"] == "sem_numero.txt" end)
    # O navegador muda o estande, mas não o resultado da leitura.
    novo = Map.merge(doc, %{"n" => 130, "tipo" => "rrt"})
    r = conn |> sinc(%{desde: r["rev"], mudancas: %{k => novo}}) |> json_response(200)
    assert %{"n" => 130, "tipo" => "planta"} = r["mudancas"][k]
    assert %{"alertas" => [%{"k" => "rrt"}]} = r["mudancas"]["est:130"]

    r =
      conn
      |> sinc(%{desde: r["rev"], mudancas: %{k => %{novo | "n" => nil}}})
      |> json_response(200)

    assert Map.fetch!(r["mudancas"], "est:130") == nil
    assert conn |> sinc(%{desde: 0, mudancas: %{"est:101" => %{}}}) |> json_response(422)
  end

  test "avisa o navegador aberto quando o banco foi trocado", %{conn: conn} do
    velho = %{epoca: "outra", desde: 9, mudancas: %{"al:2" => %{}}}
    assert %{"reiniciado" => true} = conn |> sinc(velho) |> json_response(200)
    assert (conn |> sinc(%{desde: 0}) |> json_response(200))["mudancas"] == %{}
  end

  test "consulta CNPJ, usa o cache e trata erros", %{conn: conn} do
    Req.Test.expect(Mesa.Cnpj, fn c ->
      Req.Test.json(c, %{razao_social: "BANCO", descricao_situacao_cadastral: "ATIVA", uf: "DF"})
    end)

    for _ <- 1..2 do
      r = conn |> get("/api/cnpj/00.000.000%2F0001-91") |> json_response(200)
      assert %{"razao_social" => "BANCO", "situacao" => "ATIVA"} = r
    end

    assert conn |> get("/api/cnpj/123") |> json_response(422)
    Req.Test.expect(Mesa.Cnpj, &Plug.Conn.send_resp(&1, 404, ""))
    assert conn |> get("/api/cnpj/33000167000101") |> json_response(404)
    Req.Test.expect(Mesa.Cnpj, &Plug.Conn.send_resp(&1, 500, ""))
    assert conn |> get("/api/cnpj/33000167000101") |> json_response(502)
  end

  test "a raiz é o login e leva à campanha quem já entrou", %{conn: conn, anon: anon} do
    login = get(anon, "/")
    assert response(login, 200) =~ "Entrar · Mesa de Campanha"
    assert get_resp_header(login, "cache-control") == ["no-store"]
    assert redirected_to(get(conn, "/")) == "/campanha"
    assert conn |> get("/campanha") |> response(200) =~ ~s(id="view")
    assert redirected_to(get(anon, "/campanha")) == "/"
    assert redirected_to(get(anon, "/index.html")) == "/"
    assert conn |> get("/js/modo.js") |> response(200) =~ "Ana Teste"
    assert anon |> get("/js/modo.js") |> response(200) =~ "MC_USUARIO = null"
    assert anon |> get("/saude") |> response(200)

    for p <- ~w(/server/mix.exs /README.md /.git/config /../server/mix.exs /.env) do
      assert conn |> get(p) |> response(404)
    end
  end

  test "sem login a API não responde, e escrita exige x-mesa", %{conn: conn, anon: anon} do
    for p <- ~w(/api/sincronizar /api/arquivos /api/capturas),
        do: assert(anon |> post(p) |> json_response(401))

    assert anon |> get("/api/cnpj/00000000000191") |> json_response(401)
    assert anon |> get("/api/arquivos/x") |> json_response(401)
    assert conn |> delete_req_header("x-mesa") |> post("/api/sair") |> json_response(403)
  end

  test "sair, trocar a senha e remover encerram a sessão", %{conn: conn} do
    assert conn |> post("/api/sair") |> json_response(200)
    assert conn |> sinc(%{desde: 0}) |> json_response(401)

    {:ok, token} = Mesa.Contas.entrar("ana@exemplo.org", @senha, "ip")
    assert %{nome: "Ana Teste"} = Mesa.Contas.usuario_da_sessao(token)
    {:ok, _} = Mesa.Contas.salvar("ana@exemplo.org", "Ana", "outra-senha-longa")
    assert Mesa.Contas.usuario_da_sessao(token) == nil

    {:ok, token} = Mesa.Contas.entrar("ana@exemplo.org", "outra-senha-longa", "ip")
    assert Mesa.Contas.remover("ana@exemplo.org")
    assert Mesa.Contas.usuario_da_sessao(token) == nil
  end

  test "senha errada é recusada e bloqueia depois de 10 tentativas", %{anon: anon} do
    tentar = &post(anon, "/api/entrar", %{"email" => &1, "senha" => &2})
    for _ <- 1..10, do: assert(tentar.("ana@exemplo.org", "errada") |> json_response(401))
    assert tentar.("ana@exemplo.org", @senha) |> json_response(429)
    assert tentar.("ninguem@exemplo.org", @senha) |> json_response(401)
    assert anon |> post("/api/entrar", %{}) |> json_response(422)
    :ets.delete_all_objects(:mesa_tentativas)
  end
end
