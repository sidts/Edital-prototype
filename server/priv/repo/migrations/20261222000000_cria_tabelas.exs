defmodule Mesa.Repo.Migrations.CriaTabelas do
  use Ecto.Migration

  def change do
    create table(:registros, primary_key: false) do
      add :chave, :string, primary_key: true
      add :valor, :text, null: false
      add :rev, :integer, null: false
    end

    create index(:registros, [:rev])

    create table(:arquivos, primary_key: false) do
      add :id, :string, primary_key: true
      add :sha256, :string, null: false
      add :nome, :string, null: false
      add :caminho, :string, null: false
      add :tamanho, :integer, null: false
      add :quem, :string, null: false
      timestamps(type: :utc_datetime, updated_at: false)
    end

    create index(:arquivos, [:sha256])

    create table(:cnpjs, primary_key: false) do
      add :cnpj, :string, primary_key: true
      add :dados, :map, null: false
      add :consultado_em, :utc_datetime, null: false
    end
  end
end
