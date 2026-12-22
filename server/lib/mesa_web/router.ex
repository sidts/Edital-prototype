defmodule MesaWeb.Router do
  use MesaWeb, :router

  scope "/api", MesaWeb do
    post "/sincronizar", ApiController, :sincronizar
    post "/entrar", ApiController, :entrar
    post "/sair", ApiController, :sair
    post "/arquivos", ApiController, :enviar
    post "/capturas", ApiController, :captura
    get "/arquivos/:id", ApiController, :baixar
    get "/cnpj/:cnpj", ApiController, :cnpj
  end

  match :*, "/*caminho", MesaWeb.ApiController, :nao_encontrado
end
