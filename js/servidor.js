/* Ligação com o backend (server/). Só é usada quando MC_SERVIDOR é true.

   O estado da tela vira um mapa chave → valor. Só vai para o servidor o que mudou
   em relação ao último mapa confirmado, e só volta o que outros fiscais mudaram. */
MC.servidor = (() => {
  const INTERVALO = 4000;
  const LISTAS = { file: 'files', pend: 'pend', camp: 'camps', doc: 'docs' };
  const BASE = { rec: 184, uni: 162, dup: 22 };
  let app, epoca = null, rev = 0, enviando = false, denovo = false, timer = null, online = true;
  let confirmado = new Map();  // chave → JSON canônico já conhecido pelo servidor
  let espera = new Map();      // mudanças recebidas e ainda não aplicadas na tela
  let seq = 0;

  const novoId = () => Date.now().toString(36) + '-' + String(seq++ % 1e6).padStart(6, '0') + '-' + Math.random().toString(36).slice(2, 10);
  const semente = i => '0' + String(i).padStart(3, '0');
  /* JSON com chaves em ordem, para comparar com o que volta do servidor */
  const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x)
    ? Object.fromEntries(Object.keys(x).sort().map(c => [c, x[c]])) : x);
  const hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
  const semId = ({ id, ...resto }) => resto;

  const paraMapa = () => {
    const s = app.state, m = new Map(), por = (k, v) => m.set(k, canon(v));
    /* O estado inicial do que nasceu da leitura não é enviado: apagaria a decisão de outro fiscal
       que ainda não chegou aqui. */
    const novo = (k, padrao) => padrao && !confirmado.has(k);
    new Set([...app.ALF, ...app.AL]).forEach(a => novo('al:' + a.id, a.real && a.status === 'aberto') || por('al:' + a.id, { status: a.status, just: a.just }));
    app.ST.forEach(x => por('st:' + x.n, { conf: x.conf, notif: !!x.notif }));
    app.COMP.forEach(c => novo('comp:' + c.id, c.real && c.fiscal === 'A definir') || por('comp:' + c.id, { fiscal: c.fiscal }));
    Object.entries(s.assist).forEach(([k, v]) => por('assist:' + k, v));
    Object.entries(s.est).forEach(([n, v]) => por('est:' + n, v));
    s.rules.forEach(r => por('rule:' + hash(r), { t: r }));
    s.log.forEach(l => { if (!l[3]) l[3] = novoId(); por('log:' + l[3], { l: l.slice(0, 3) }); });
    Object.entries(LISTAS).forEach(([p, lista]) => s[lista].forEach(x => {
      if (x.st === 'proc') return;
      if (!x.id) x.id = novoId();
      por(p + ':' + x.id, semId(x));
    }));
    /* decisões de alertas e empresas que não estão na tela agora continuam valendo */
    confirmado.forEach((v, k) => { if (/^(al|comp):/.test(k) && !m.has(k)) m.set(k, v); });
    return m;
  };

  const doMapa = m => {
    const s = app.state, g = {};
    m.forEach((txt, chave) => {
      const i = chave.indexOf(':'), p = chave.slice(0, i);
      (g[p] = g[p] || []).push([chave.slice(i + 1), JSON.parse(txt)]);
    });
    const ordem = (a, b) => a[0] < b[0] ? -1 : 1, lista = p => (g[p] || []).sort(ordem);
    const proc = s.files.filter(f => f.st === 'proc');
    Object.entries(LISTAS).forEach(([p, nome]) => { s[nome] = lista(p).map(([id, v]) => ({ ...v, id })); });
    s.files = [...proc, ...s.files.reverse()];
    s.est = Object.fromEntries(lista('est'));
    app.derivar();
    lista('al').forEach(([id, v]) => { const a = [...app.ALF, ...app.AL].find(x => String(x.id) === id); if (a) Object.assign(a, v); });
    lista('st').forEach(([n, v]) => { const x = app.ST.find(y => y.n === +n); if (x) Object.assign(x, v); });
    lista('comp').forEach(([id, v]) => { const c = app.COMP.find(x => x.id === id); if (c) Object.assign(c, v); });
    s.assist = Object.fromEntries(lista('assist'));
    s.rules = lista('rule').map(([, v]) => v.t);
    s.log = lista('log').map(([id, v]) => [...v.l, id]).reverse();
    recalcular();
    app.derivar();
  };

  const recalcular = () => {
    const s = app.state, t = { ...BASE };
    s.files.forEach(f => { if (f.q) { t.rec += f.q.rec; t.uni += f.q.uni; t.dup += f.q.dup; } });
    s.stats = { ...t, enc: t.uni - s.pend.filter(p => !p.path.startsWith('Vistoria/')).length };
  };

  /* Não redesenha enquanto a pessoa está digitando, decidindo ou escolhendo um estande. */
  const ocupado = () => {
    const a = document.activeElement;
    const m = document.getElementById('modal');
    /* o modal de envio não edita nada: a tela por trás pode atualizar */
    return (m.classList.contains('on') && !m.dataset.envio && !m.dataset.resumo)
      || !!document.querySelector('[data-mexido]')
      || !!(a && a.matches('input:not([type=file]):not([type=checkbox]),select,textarea'));
  };

  const aplicar = () => {
    if (!espera.size || ocupado()) return;
    const atual = paraMapa(), recebidas = espera;
    espera = new Map();
    recebidas.forEach((v, k) => {
      const mudouAqui = atual.get(k) !== confirmado.get(k);
      if (v === null) confirmado.delete(k); else confirmado.set(k, v);
      if (mudouAqui) return;  // a edição local ainda vai ser enviada
      if (v === null) atual.delete(k); else atual.set(k, v);
    });
    doMapa(atual);
    app.redesenhar();
  };

  const diferencas = () => {
    const atual = paraMapa(), d = {};
    atual.forEach((v, k) => { if (confirmado.get(k) !== v) d[k] = JSON.parse(v); });
    confirmado.forEach((v, k) => { if (!atual.has(k)) d[k] = null; });
    return d;
  };

  const chamar = async (url, opts = {}) => {
    const r = await fetch(url, { ...opts, headers: { 'x-mesa': '1', ...(opts.headers || {}) } });
    const corpo = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(corpo.erro || (r.status === 413 ? 'Arquivo acima de 100 MB.' : 'O servidor recusou o pedido (' + r.status + ').')), { status: r.status });
    return corpo;
  };

  const avisar = (ok, texto) => {
    if (ok && online) return;
    online = ok;
    const d = document.querySelector('.demo');
    if (!d) return;
    d.dataset.txt = d.dataset.txt || d.textContent;
    d.textContent = ok ? d.dataset.txt : texto || 'Sem conexão com o servidor. Não feche esta página: o que você fizer será enviado quando a conexão voltar.';
  };

  const sincronizar = async () => {
    if (enviando) { denovo = true; return; }
    enviando = true;
    clearTimeout(timer);
    try {
      const mudancas = diferencas();
      const r = await chamar('api/sincronizar', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ epoca, desde: rev, mudancas })
      });
      if (r.reiniciado) { epoca = null; confirmado = paraMapa(); location.reload(); return; }
      epoca = r.epoca; rev = r.rev;
      Object.entries(mudancas).forEach(([k, v]) => {
        espera.delete(k);
        if (v === null) confirmado.delete(k); else confirmado.set(k, canon(v));
      });
      Object.entries(r.mudancas).forEach(([k, v]) => {
        const novo = v === null ? null : canon(v);
        if ((novo === null ? undefined : novo) !== confirmado.get(k)) espera.set(k, novo);
        else espera.delete(k);
      });
      avisar(true);
      aplicar();
    } catch (e) {
      console.warn('Falha ao sincronizar.', e);
      if (e.status === 401 && !Object.keys(diferencas()).length) { location.replace('/'); return; }
      avisar(false, e.status === 401 && 'Sua sessão terminou. Entre de novo em outra aba e volte para esta: o que você fez aqui ainda não foi enviado.');
    } finally {
      enviando = false;
      if (denovo) { denovo = false; sincronizar(); }
      else timer = setTimeout(() => document.hidden ? null : sincronizar(), INTERVALO);
    }
  };

  const conectar = a => {
    app = a;
    const s = app.state;
    s.log.forEach((l, i) => { l[3] = semente(999 - i); });
    s.files.forEach((f, i) => { f.id = semente(999 - i); });
    ['pend', 'camps'].forEach(k => s[k].forEach((x, i) => { x.id = semente(i); }));
    confirmado = paraMapa();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sincronizar(); });
    document.addEventListener('change', e => { if (/^ps\d+$/.test(e.target.id)) e.target.dataset.mexido = '1'; });
    window.addEventListener('beforeunload', e => { if (document.getElementById('modal').dataset.envio || Object.keys(diferencas()).length) e.preventDefault(); });
    return sincronizar();
  };

  const formulario = campos => {
    const f = new FormData();
    campos.forEach(([k, v, nome]) => nome ? f.append(k, v, nome) : f.append(k, v));
    return { method: 'POST', body: f };
  };

  /* Com XMLHttpRequest porque o fetch não informa o progresso do envio. */
  const enviarLote = (itens, progresso, sinal) => new Promise((ok, erro) => {
    const x = new XMLHttpRequest();
    const cancelar = () => x.abort();
    x.open('POST', 'api/arquivos');
    x.setRequestHeader('x-mesa', '1');
    x.responseType = 'json';
    x.upload.onprogress = e => progresso(e.lengthComputable ? e.loaded / e.total : 0);
    x.upload.onload = () => progresso(1, 'org');
    x.onload = () => x.status === 200 && x.response ? ok(x.response)
      : erro(new Error((x.response && x.response.erro) || (x.status === 413 ? 'o envio passa de 100 MB.' : 'o servidor recusou (' + x.status + ').')));
    x.onerror = () => erro(new Error('sem conexão com o servidor.'));
    x.onabort = () => erro(new DOMException('Cancelado', 'AbortError'));
    x.onloadend = () => sinal.removeEventListener('abort', cancelar);
    sinal.addEventListener('abort', cancelar);
    x.send(formulario(itens.flatMap(i => [['arquivos[]', i.file, i.file.name], ['caminhos[]', i.caminho || '']])).body);
  });

  /* itens: [{file, caminho}]. Vai em lotes, para uma pasta poder passar do limite de um envio só. */
  const LOTE_BYTES = 100e6, LOTE_ARQUIVOS = 200;
  const enviar = async (itens, { progresso, sinal, parcial }) => {
    const lotes = [];
    let bytes = Infinity;
    itens.forEach(i => {
      if (bytes + i.file.size > LOTE_BYTES || lotes[lotes.length - 1].length >= LOTE_ARQUIVOS) { lotes.push([]); bytes = 0; }
      lotes[lotes.length - 1].push(i);
      bytes += i.file.size;
    });
    let feitos = 0;
    try {
      for (const lote of lotes) {
        sinal.throwIfAborted();
        const peso = lote.reduce((s, i) => s + i.file.size, 0);
        parcial(await enviarLote(lote, (f, fase) => progresso(feitos + f * peso, fase), sinal));
        feitos += peso;
      }
    } finally {
      await sincronizar();
    }
  };
  const capturar = async file => (await chamar('api/capturas', formulario([['arquivo', file, file.name]]))).id;

  /* Arquivos soltos na tela, entrando nas pastas e guardando o caminho de cada um. */
  const soltos = async (dt, achou = () => {}) => {
    const entradas = [...dt.items].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
    if (!entradas.length) return [...dt.files].map(file => ({ file }));
    const itens = [];
    const andar = async e => {
      if (e.isFile) {
        const file = await new Promise((ok, erro) => e.file(ok, erro));
        const caminho = e.fullPath.replace(/^\//, '');
        itens.push({ file, caminho: caminho.includes('/') ? caminho : '' });
        achou(itens.length);
      } else {
        const leitor = e.createReader();
        for (;;) {
          const lote = await new Promise((ok, erro) => leitor.readEntries(ok, erro));
          if (!lote.length) break;
          for (const x of lote) await andar(x);
        }
      }
    };
    for (const e of entradas) await andar(e);
    return itens;
  };

  return {
    conectar, enviar, capturar, soltos, recalcular,
    mudou: () => sincronizar(),
    cnpj: n => chamar('api/cnpj/' + encodeURIComponent(n)),
    sair: () => chamar('api/sair', { method: 'POST' }),
    arquivo: id => 'api/arquivos/' + encodeURIComponent(id)
  };
})();
