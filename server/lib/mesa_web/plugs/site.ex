defmodule MesaWeb.Plugs.Site do
  @moduledoc """
  Serve o frontend estático, o mesmo que vai para o GitHub Pages.

  `/` é o login, ou leva a `/campanha` quem já entrou.
  """
  import Plug.Conn
  alias MesaWeb.Plugs.Acesso

  # Lista fechada: em desenvolvimento a pasta servida é a raiz do repositório.
  @arquivos ~w(index.html login.html css js img)

  def init(_) do
    base = [at: "/", from: {__MODULE__, :dir, []}, only: @arquivos]

    # Páginas sem cache: o mesmo endereço muda conforme a pessoa entrou ou não.
    %{
      arquivos: Plug.Static.init(base),
      paginas: Plug.Static.init([cache_control_for_etags: "no-store"] ++ base)
    }
  end

  def dir, do: Application.get_env(:mesa, :site_dir) || Application.app_dir(:mesa, "priv/site")

  # No Pages este arquivo diz `false`; aqui liga o modo servidor e diz quem entrou.
  def call(%{path_info: ["js", "modo.js"]} = conn, _) do
    usuario = conn.assigns.usuario && %{nome: conn.assigns.usuario.nome, perfil: "Fiscal"}

    conn
    |> put_resp_content_type("text/javascript")
    |> put_resp_header("cache-control", "no-store")
    |> send_resp(
      200,
      "window.MC_SERVIDOR = true;\nwindow.MC_USUARIO = #{Jason.encode!(usuario)};\n"
    )
    |> halt()
  end

  def call(%{path_info: []} = conn, opts) do
    if conn.assigns.usuario,
      do: Acesso.ir_para(conn, "/campanha"),
      else: pagina(conn, "login.html", opts)
  end

  def call(%{path_info: ["campanha"]} = conn, opts), do: pagina(conn, "index.html", opts)
  def call(%{path_info: ["login.html"]} = conn, _), do: Acesso.ir_para(conn, "/")
  def call(%{path_info: ["index.html"]} = conn, _), do: Acesso.ir_para(conn, "/campanha")
  def call(conn, opts), do: Plug.Static.call(conn, opts.arquivos)

  defp pagina(conn, arquivo, opts),
    do: Plug.Static.call(%{conn | path_info: [arquivo]}, opts.paginas)
end
