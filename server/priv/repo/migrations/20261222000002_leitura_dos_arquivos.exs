defmodule Mesa.Repo.Migrations.LeituraDosArquivos do
  use Ecto.Migration

  def change do
    alter table(:arquivos) do
      # JSON com o que foi lido; nulo enquanto o arquivo espera leitura.
      add :leitura, :text
    end
  end
end
