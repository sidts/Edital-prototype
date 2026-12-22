defmodule MesaWeb.Plugs.Acesso do
  @moduledoc """
  Exige login antes de qualquer leitura do corpo da requisição.

  Ficam abertos só a tela de login, os arquivos estáticos (os mesmos do GitHub
  Pages) e `/saude`. Toda escrita precisa do cabeçalho `x-mesa`, que outro site
  não consegue enviar daqui (CSRF).
  """
  import Plug.Conn
  alias Mesa.Contas

  @cookie "mesa_sessao"

  def init(opts), do: opts

  def call(%{request_path: "/saude"} = conn, _), do: conn |> send_resp(200, "ok") |> halt()

  def call(conn, _) do
    conn = fetch_cookies(conn)
    conn = assign(conn, :usuario, Contas.usuario_da_sessao(conn.cookies[@cookie]))

    cond do
      conn.method not in ~w(GET HEAD) and get_req_header(conn, "x-mesa") == [] ->
        json(conn, 403, "Requisição recusada.")

      conn.assigns.usuario || aberto?(conn.path_info) ->
        conn

      match?(["api" | _], conn.path_info) ->
        json(conn, 401, "Sua sessão terminou. Entre de novo.")

      true ->
        ir_para(conn, "/")
    end
  end

  def token(conn), do: conn.cookies[@cookie]

  def guardar(conn, token) do
    put_resp_cookie(
      conn,
      @cookie,
      token,
      opcoes(conn) ++ [max_age: Contas.dias_sessao() * 86_400]
    )
  end

  def esquecer(conn), do: delete_resp_cookie(conn, @cookie, opcoes(conn))

  def ir_para(conn, caminho) do
    conn
    |> put_resp_header("location", caminho)
    |> put_resp_header("cache-control", "no-store")
    |> send_resp(302, "")
    |> halt()
  end

  defp opcoes(conn), do: [http_only: true, same_site: "Lax", secure: conn.scheme == :https]

  defp aberto?([]), do: true
  defp aberto?([p | _]) when p in ~w(css js img), do: true
  defp aberto?(["api", "entrar"]), do: true
  defp aberto?(_), do: false

  defp json(conn, status, msg) do
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(status, Jason.encode!(%{erro: msg}))
    |> halt()
  end
end
