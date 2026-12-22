defmodule MesaWeb.ApiController do
  use MesaWeb, :controller
  alias Mesa.{Arquivos, Cnpj, Contas, Registros}
  alias MesaWeb.Plugs.Acesso

  def sincronizar(conn, %{"desde" => desde} = p) when is_integer(desde) do
    case Registros.sincronizar(p["epoca"], desde, p["mudancas"] || %{}, quem(conn)) do
      {:ok, resposta} -> json(conn, resposta)
      {:error, msg} -> erro(conn, 422, msg)
    end
  end

  def sincronizar(conn, _), do: erro(conn, 422, "Faltou a revisão.")

  def entrar(conn, %{"email" => email, "senha" => senha})
      when is_binary(email) and is_binary(senha) do
    case Contas.entrar(email, senha, origem(conn)) do
      {:ok, token} ->
        conn |> Acesso.guardar(token) |> json(%{ok: true})

      {:error, :invalido} ->
        erro(conn, 401, "E-mail ou senha incorretos.")

      {:error, :bloqueado} ->
        erro(conn, 429, "Muitas tentativas. Espere 15 minutos e tente de novo.")
    end
  end

  def entrar(conn, _), do: erro(conn, 422, "Informe o e-mail e a senha.")

  def sair(conn, _) do
    Contas.sair(Acesso.token(conn))
    conn |> Acesso.esquecer() |> json(%{ok: true})
  end

  def enviar(conn, %{"arquivos" => [_ | _] = arquivos} = p) do
    caminhos = if is_list(p["caminhos"]), do: p["caminhos"], else: []

    envios =
      arquivos
      |> Enum.with_index()
      |> Enum.flat_map(fn
        {%Plug.Upload{} = u, i} -> [envio(u, Enum.at(caminhos, i))]
        _ -> []
      end)

    json(conn, Arquivos.receber(envios, quem(conn)))
  end

  def enviar(conn, _), do: erro(conn, 422, "Nenhum arquivo recebido.")

  def captura(conn, %{"arquivo" => %Plug.Upload{} = u}),
    do:
      json(conn, %{id: Arquivos.guardar_captura(envio(u, "Capturas/" <> u.filename), quem(conn))})

  def captura(conn, _), do: erro(conn, 422, "Nenhum arquivo recebido.")

  # Sempre como anexo: um HTML enviado por alguém não pode rodar neste domínio.
  def baixar(conn, %{"id" => id}) do
    with %{path: path, nome: nome} <- Arquivos.buscar(id), true <- File.exists?(path) do
      conn
      |> put_resp_header("x-content-type-options", "nosniff")
      |> send_download({:file, path}, filename: nome, content_type: "application/octet-stream")
    else
      _ -> erro(conn, 404, "Arquivo não encontrado.")
    end
  end

  def cnpj(conn, %{"cnpj" => cnpj}) do
    case Cnpj.consultar(cnpj) do
      {:ok, dados} -> json(conn, dados)
      {:error, :invalido} -> erro(conn, 422, "CNPJ inválido. Confira os dígitos.")
      {:error, :nao_encontrado} -> erro(conn, 404, "CNPJ não encontrado na base da Receita.")
      {:error, :indisponivel} -> erro(conn, 502, "A consulta está fora do ar. Tente de novo.")
    end
  end

  def nao_encontrado(%{path_info: ["api" | _]} = conn, _), do: erro(conn, 404, "Não encontrado.")

  def nao_encontrado(conn, _) do
    conn
    |> put_resp_content_type("text/html")
    |> send_file(404, Path.join(MesaWeb.Plugs.Site.dir(), "404.html"))
  end

  defp envio(%Plug.Upload{} = u, caminho) do
    nome = u.filename |> String.replace("\\", "/") |> Path.basename() |> String.slice(0, 200)

    caminho =
      if is_binary(caminho) and caminho != "",
        do: caminho |> String.replace("\\", "/") |> String.slice(0, 500),
        else: "Upload/" <> nome

    %{path: u.path, nome: nome, caminho: caminho}
  end

  defp quem(conn), do: conn.assigns.usuario.nome

  # O proxy do Fly sempre define este cabeçalho; fora dele, vale o endereço da conexão.
  defp origem(conn) do
    case get_req_header(conn, "fly-client-ip") do
      [ip | _] -> ip
      [] -> conn.remote_ip |> :inet.ntoa() |> to_string()
    end
  end

  defp erro(conn, status, msg), do: conn |> put_status(status) |> json(%{erro: msg})
end
