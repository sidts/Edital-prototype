defmodule Mesa.Repo.Migrations.CriaUsuarios do
  use Ecto.Migration

  def change do
    create table(:usuarios) do
      add :email, :string, null: false
      add :nome, :string, null: false
      add :senha_hash, :string, null: false
    end

    create unique_index(:usuarios, [:email])

    create table(:sessoes, primary_key: false) do
      add :token_hash, :string, primary_key: true
      add :usuario_id, references(:usuarios, on_delete: :delete_all), null: false
      add :expira_em, :integer, null: false
    end

    create index(:sessoes, [:usuario_id])
  end
end
