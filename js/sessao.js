/* Sessão de demonstração e armazenamento local.
   Não há autenticação real: o login só guarda qual perfil fictício está usando o protótipo.
   Tudo fica no localStorage deste navegador; nada é enviado a servidores. */
window.MC = (() => {
  const CHAVE_SESSAO = 'mc_sessao_v1';
  const ler = chave => {
    try { const v = localStorage.getItem(chave); return v ? JSON.parse(v) : null; }
    catch (e) { return null; }
  };
  const gravar = (chave, valor) => {
    try { localStorage.setItem(chave, JSON.stringify(valor)); return true; }
    catch (e) { return false; }
  };
  const apagar = chave => {
    try { localStorage.removeItem(chave); } catch (e) { /* sem armazenamento: nada a apagar */ }
  };
  return {
    ler, gravar, apagar,
    /* com servidor, quem diz quem entrou é o js/modo.js respondido por ele */
    sessao: () => window.MC_SERVIDOR ? window.MC_USUARIO || null : ler(CHAVE_SESSAO),
    entrar: perfil => gravar(CHAVE_SESSAO, { ...perfil, desde: new Date().toISOString() }),
    sair: () => apagar(CHAVE_SESSAO)
  };
})();
