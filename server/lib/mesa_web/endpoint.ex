defmodule MesaWeb.Endpoint do
  use Phoenix.Endpoint, otp_app: :mesa

  if code_reloading? do
    plug Phoenix.CodeReloader
    plug Phoenix.Ecto.CheckRepoStatus, otp_app: :mesa
  end

  plug Plug.RequestId
  plug Plug.Telemetry, event_prefix: [:phoenix, :endpoint]

  # Antes do parser: quem não tem acesso não consegue nem enviar arquivo.
  plug MesaWeb.Plugs.Acesso
  plug MesaWeb.Plugs.Site

  # `length` vale para os campos de texto; `file_length`, para os arquivos (100 MB com folga).
  plug Plug.Parsers,
    parsers: [{:multipart, length: 2_000_000, file_length: 101_000_000}, :json],
    pass: [],
    json_decoder: Phoenix.json_library()

  plug Plug.Head
  plug MesaWeb.Router
end
