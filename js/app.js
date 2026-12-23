{
const $=s=>document.querySelector(s);
const SESSAO=MC.sessao()||{nome:'Marina Alves',perfil:'Fiscal'};
const USER=SESSAO.nome;
const SRV=!!window.MC_SERVIDOR; /* true quando servido pelo backend em server/ */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now=()=>{const d=new Date();return (SRV?String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0'):'hoje')+', '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};

/* ---------- dados fictícios ---------- */
const EXP=['Verde Vivo','Raiz Orgânica','Ponte Digital','Estúdio Norte','Vértice Solar','Trama Brasil','Casa Aurora','Pausa Boa','Lumen Saúde','Mar Aberto Turismo','Grão Fino Cafés','Nuvem Clara','Pedra Lisa','Atlas Educação','Órbita Tecnologia','Fio de Ouro','Rota Sul','Brisa Móveis','Ciclo Verde','Prumo Engenharia','Selo Azul','Horizonte Agro','Lince Segurança','Folha Nova','Tinta Viva','Polo Têxtil','Cais Logística','Âmbar Cosméticos','Faro Seguros','Vila Doce','Onda Sonora','Marco Zero','Ipê Florestal','Quinta Arte','Rede Viva','Sabiá Brinquedos','Bússola Viagens','Cume Outdoor','Lótus Bem-estar','Trilha Bikes'];
const AUT=['Caio Nogueira','Nina Carvalho','Rafael Costa','Marina Duarte','Theo Almeida','Lia Martins','Bruno Siqueira','Helena Prado','Davi Rocha','Clara Menezes','Igor Pacheco','Sofia Ramos','Pedro Vasques','Ana Lobo','Gustavo Faria','Isabela Teles','Leo Barros','Júlia Freire','Mateus Pinho','Laura Quintana','Otávio Reis','Beatriz Melo','Renan Dias','Carla Vidal','Hugo Sales','Paula Brito','Vitor Lemos','Elisa Moura','Samuel Cruz','Manu Teixeira','Diego Aguiar','Tânia Rezende','Fábio Sena','Rita Calado','Alan Ferraz','Bianca Luz','Ciro Matos','Dora Nunes','Enzo Paiva','Flávia Gouveia'];
const COMP=[
 {id:'xyz',nome:'XYZ Montagens',vars:['XYZ Stands Ltda','XYZ Eventos'],cap:7,reg:'CAU ativo · RT inativo',uf:'SP'},
 {id:'forma',nome:'Forma Expo',vars:[],cap:4,reg:'CAU ativo',uf:'SP'},
 {id:'atelie',nome:'Ateliê Modular',vars:[],cap:3,reg:'CAU ativo',uf:'SP'},
 {id:'linha',nome:'Linha Cenografia',vars:[],cap:2,reg:'CAU ativo',uf:'SP'},
 {id:'ponto',nome:'Ponto Estruturas',vars:[],cap:3,reg:'CREA-SP ativo',uf:'SP'},
 {id:'nexo',nome:'Nexo Montagens',vars:['Nexo Stands'],cap:4,reg:'Sem registro',uf:'SP'},
 {id:'cubo',nome:'Cubo Stands',vars:[],cap:3,reg:'CAU ativo',uf:'SP'},
 {id:'arco',nome:'Arco Feiras',vars:[],cap:3,reg:'CAU ativo',uf:'SP'},
 {id:'prisma',nome:'Prisma Montagens',vars:[],cap:3,reg:'CREA-SP ativo',uf:'SP'},
 {id:'vela',nome:'Vela Cenografia',vars:[],cap:2,reg:'CAU ativo',uf:'SP'},
 {id:'duna',nome:'Duna Estruturas',vars:[],cap:3,reg:'CREA-RS a confirmar',uf:'RS'},
 {id:'sol',nome:'Sol Nascente Stands',vars:[],cap:3,reg:'CAU ativo',uf:'SP'}];
COMP.forEach((c,i)=>{c.cnpj='00.000.000/0001-'+String(10+i);c.fiscal=['Camila Azevedo','Marina Alves','Rafael Lima','Beatriz Souza'][i%4]});
const FISC=['Marina Alves','Camila Azevedo','Rafael Lima','Beatriz Souza'];
const FIX={101:'forma',102:'ponto',103:'atelie',104:'linha',108:'nexo',137:'duna',105:'xyz',106:'xyz',115:'xyz',121:'xyz',128:'xyz',136:'xyz',140:'xyz'};
const XV={105:'XYZ Eventos',106:'XYZ Montagens',115:'XYZ Eventos',121:'XYZ Stands Ltda',128:'XYZ Montagens',136:'XYZ Stands Ltda',140:'XYZ Montagens'};
const used={};Object.values(FIX).forEach(k=>used[k]=(used[k]||0)+1);
const pool=COMP.filter(c=>c.id!=='xyz');let pi=0;
const SEMPASTA=[112,118,130,133];
const ST=EXP.map((exp,i)=>{
  const n=101+i;let m=FIX[n];
  if(!m){for(let g=0;g<40;g++){const c=pool[pi%pool.length];pi++;if((used[c.id]||0)<c.cap){m=c.id;used[c.id]=(used[c.id]||0)+1;break}}}
  const pasta=!SEMPASTA.includes(n);
  const c=COMP.find(x=>x.id===m);
  return {n,exp,mont:m,montNome:XV[n]||c.nome,autor:pasta?AUT[i]:'—',reg:pasta?'A'+(10000+n*37)+'-'+(n%9):'—',pasta,rrt:pasta?(n===104?'Não':n===124?'Divergente':'Sim'):'—',sit:!pasta?'—':n===127?'Sem registro':n===106?'Não localizado':'Ativo',tri:'reg',conf:'confirmar'};
});
const S=n=>ST.find(s=>s.n===n);
const RULES=['Projeto sem RRT de projeto','Empresa atuando sem registro','Responsável técnico inativo','RRT em desacordo','Estande sem responsável técnico','Pessoa física sem registro'];
let AID=0;
/* alertas do estande (documento, foto, profissional) */
const AL=[
 [104,1,'cri','Projeto sem RRT de projeto','Carimbo da planta indica Arq. Marina Duarte; não há RRT de projeto na pasta.'],
 [112,5,'cri','Estande fotografado sem pasta','Foto da vistoria IMG_0112; nenhuma documentação recebida para o estande.'],
 [118,5,'cri','Estande fotografado sem pasta','Foto da vistoria IMG_0118; nenhuma documentação recebida para o estande.'],
 [127,6,'cri','Pessoa física sem registro','Carimbo assinado por Vitor Lemos, sem registro no CAU nem no CREA-SP. Consulta ao CFT pendente (assistida).'],
 [133,5,'cri','Estande fotografado sem pasta','Foto da vistoria IMG_0133; nenhuma documentação recebida para o estande.'],
 [106,6,'duv','Registro profissional não localizado','Nome no carimbo com grafia diferente do cadastro; consulta sem resultado exato.'],
 [115,4,'duv','RRT com endereço divergente','RRT cita Pavilhão B, rua 3; termo de responsabilidade cita Pavilhão A.'],
 [124,4,'duv','Atividade do RRT divergente','RRT é de execução; a planta da pasta é de projeto de arquitetura.'],
 [130,5,'duv','Foto sem estande marcado','Foto enviada sem estande escolhido no app; nenhuma pasta correspondente. A fiscal precisa indicar o estande.'],
 [137,2,'duv','Registro da montadora fora de SP','Duna Estruturas tem sede no RS; consulta ao CREA-RS pendente (assistida).']
].map(a=>({id:++AID,n:a[0],rule:a[1],sev:a[2],tit:a[3],ev:a[4],emp:null,status:'aberto',just:'',time:'hoje, 09:'+String(8+AID*2).padStart(2,'0')}));
/* alertas da empresa: valem para TODOS os estandes em que ela atua */
const COMPRULES=[
 ['nexo',2,'cri','Montadora sem registro',(c,k)=>`${c.nome}: CNAE 7111-1/00 (arquitetura), sem registro no CAU nem no CREA-SP. A mesma empresa atua em ${k} estandes.`],
 ['xyz',3,'duv','Responsável técnico inativo (a confirmar)',(c,k)=>`${c.nome} tem registro no CAU, mas o responsável técnico consta como inativo. A situação do RT depende do que a API do CAU trouxer; até lá, confirmar na consulta. Atua em ${k} estandes.`]];
COMPRULES.forEach(([id,rule,sev,tit,ev])=>{const c=COMP.find(x=>x.id===id),sts=ST.filter(s=>s.mont===id);
 sts.forEach(s=>AL.push({id:++AID,n:s.n,rule,sev,tit,ev:ev(c,sts.length),evf:ev,emp:id,status:'aberto',just:'',time:'hoje, 09:'+String(8+AID*2).padStart(2,'0')}))});
const ALn=n=>AL.filter(a=>a.n===n);
const SEV={cri:2,duv:1,reg:0};
const retri=()=>ST.forEach(s=>{const al=ALn(s.n).filter(a=>a.status!=='descartado');s.tri=al.reduce((m,a)=>SEV[a.sev]>SEV[m]?a.sev:m,'reg')});
retri();
/* status do fluxo por unidade (etapa 11) */
const stOf=s=>{const al=ALn(s.n),open=al.some(a=>a.status==='aberto'),acc=al.some(a=>a.status==='aceito');
 if(s.notif)return 'Notificado';if(s.conf==='ok'&&!open)return 'Concluído';if(!s.pasta&&open)return 'Com pendência';if(open||acc)return 'Em análise';return 'Recebido'};
const ST_COR={'Recebido':'#6B7280','Em análise':'#D97706','Com pendência':'#DC2626','Notificado':'#2563EB','Concluído':'#059669'};
/* consultas às bases, com evidência */
const CNAE=id=>id==='nexo'?'7111-1/00 · Serviços de arquitetura':'7319-0/01 · Criação de estandes para feiras';
const consOf=s=>{const c=COMP.find(x=>x.id===s.mont),rows=[];
 if(s.real){if(s.autor!=='—'||s.reg!=='—')rows.push({k:'cau-pf',fonte:/CREA/i.test(s.reg)?'CREA · profissional':'CAU · profissional',modo:'Assistida',q:[s.autor,s.reg].filter(x=>x!=='—').join(' · '),assist:true});
  if(s.mont!==SEMMONT)rows.push({k:'cau-pj',fonte:'CAU ou CREA · empresa',modo:'Assistida',q:c.nome+(c.cnpj!=='—'?' · '+c.cnpj:''),assist:true})}
 else{
 if(s.pasta)rows.push({k:'cau-pf',fonte:'CAU · profissional',modo:'Automática',q:s.autor,resp:s.sit,quando:'hoje, 09:08'});
 rows.push({k:'cau-pj',fonte:'CAU · empresa',modo:'Automática',q:c.nome,resp:/CAU/.test(c.reg)?c.reg:'Sem registro no CAU',quando:'hoje, 09:08'});
 rows.push({k:'rfb',fonte:'Receita · CNPJ',modo:'Automática',q:c.cnpj,resp:'Ativa · CNAE '+CNAE(c.id)+' · sede '+c.uf,quando:'hoje, 09:09'});
 if(!/CAU/.test(c.reg)&&c.uf==='SP')rows.push({k:'crea-sp',fonte:'CREA-SP · empresa',modo:'Automática',q:c.cnpj,resp:/CREA-SP ativo/.test(c.reg)?'Registro ativo':'Sem registro',quando:'hoje, 09:10'});
 if(c.uf!=='SP')rows.push({k:'crea-'+c.uf.toLowerCase(),fonte:'CREA-'+c.uf+' · empresa',modo:'Assistida',q:c.cnpj,assist:true});
 if(s.n===127)rows.push({k:'cft',fonte:'CFT · profissional',modo:'Assistida',q:s.autor,assist:true})}
 return rows.map(r=>{const key=s.n+':'+r.k,a=state.assist[key];if(r.assist){r.key=key;if(a)Object.assign(r,{resp:a.resp+(a.obs?' · '+a.obs:''),quando:a.quando,quem:a.quem,cap:a.file,arq:a.arq})}else{r.cap='captura_'+r.k+'_'+s.n+'.png'}return r})};
/* duplicados removidos na normalização (etapa 2) */
const DUPS=[
 {nm:'ART_eng_Joao_Ribeiro.pdf',tipo:'ART',keep:'Documentos gerais/ART_eng_Joao_Ribeiro.pdf',also:['Expositores/Estande 105/ART.pdf','Expositores/Estande 106/docs/ART_eng.pdf','Expositores/Estande 115/ART.pdf','Expositores/Estande 121/ART.pdf','Expositores/Estande 128/ART (1).pdf','Expositores/Estande 136/ART.pdf','Expositores/Estande 140/ART.pdf','Por tipo/ARTs/ART_eng_Joao_Ribeiro.pdf','Pendrive/XYZ/ART.pdf','Pendrive/XYZ/ART_copia.pdf'],how:'Arquivo idêntico'},
 {nm:'termo_responsabilidade_modelo.pdf',tipo:'Termo (modelo da organizadora)',keep:'Documentos gerais/termo_responsabilidade_modelo.pdf',also:['Expositores/Estande 101/termo_modelo.pdf','Expositores/Estande 109/termo.pdf','Por tipo/Termos/modelo.pdf','Pendrive/Forma Expo/termo.pdf','Pendrive/termo (2).pdf'],how:'Arquivo idêntico'},
 {nm:'regulamento_montagem_2027.pdf',tipo:'Regulamento da feira',keep:'Documentos gerais/regulamento_montagem_2027.pdf',also:['Pendrive/regulamento.pdf','Por tipo/Outros/regulamento_montagem.pdf','Expositores/Estande 120/regulamento.pdf','Arquivos soltos/regulamento_v2.pdf'],how:'Texto quase igual (só muda a capa)'},
 {nm:'logo_xyz_montagens.png',tipo:'Imagem',keep:'Pendrive/XYZ/logo_xyz_montagens.png',also:['Expositores/Estande 105/logo.png','Expositores/Estande 128/logo.png','Expositores/Estande 140/logo_xyz.png'],how:'Imagem igual em tamanhos diferentes'}];

const state={
  files:[{nm:'Feira_Ficticia_2027.zip',sub:'ZIP do pendrive · 24,8 MB · 131 arquivos',k:'zip',st:'ok',dest:'Processado'},
         {nm:'drive.google.com/feira-ficticia',sub:'Link compartilhado · Drive · 51 arquivos',k:'link',st:'ok',dest:'Processado'},
         {nm:'IMG_0114.jpg',sub:'Expositores/Estande 114/Fotos/IMG_0114.jpg',k:'img',st:'ok',dest:'Estande 114'},
         {nm:'planta_estande_114.pdf',sub:'Expositores/Estande 114/Projeto/planta_estande_114.pdf',k:'pdf',st:'ok',dest:'Estande 114'},
         {nm:'anotacoes_montadora.txt',sub:'Arquivos soltos/anotacoes_montadora.txt',k:'txt',st:'pend',dest:'Sem unidade'}],
  stats:{rec:184,uni:162,dup:22,enc:159},
  pend:[{nm:'anotacoes_montadora.txt',path:'Arquivos soltos/anotacoes_montadora.txt',k:'txt',sug:null},
        {nm:'termo_assinado.docx',path:'Documentos recebidos/termo_assinado.docx',k:'doc',sug:126},
        {nm:'planta_final.pdf',path:'Projetos/planta_final.pdf',k:'pdf',sug:null}],
  rules:[],docs:[],est:{},
  camps:[{nome:'Feira Fictícia 2027',tipo:'Evento',org:'Expo Exemplo S.A.',local:'São Paulo Expo',datas:'18–21 mar, 2027',n:40,last:'hoje, 09:42'}],
  log:[['hoje, 09:02','Sistema','Campanha Feira Fictícia 2027 criada com conjunto de teste'],['hoje, 09:04','Marina Alves','Recebido ZIP do pendrive (131 arquivos)'],['hoje, 09:05','Marina Alves','Recebido link do Drive (51 arquivos)'],['hoje, 09:07','Sistema','184 arquivos processados · 22 duplicados · 3 sem unidade'],['hoje, 09:08','Sistema','Consultas simuladas: 40 ao CAU, 12 à Receita'],['hoje, 09:10','Sistema','Consultas automáticas ao CREA-SP: 4 · consultas assistidas pendentes: CREA-RS (3), CFT (1)'],['hoje, 09:12','Sistema',AL.length+' alertas gerados pelas 6 regras ('+AL.filter(a=>a.emp).length+' vêm de regra da empresa e valem para todos os estandes dela)']],
  assist:{},uq:'',uf:'todas',us:1,sel:new Set(),tab:'pend',offline:false,queue:[],vst:112,vres:null,pt:null
};
state.log.reverse();

/* ---------- estandes com arquivos lidos ----------
   Quando o servidor leu arquivos de um estande, valem os dados lidos no lugar dos fictícios. */
const SEMMONT='r-nao-identificada',STO=ST.map(s=>({...s})),ALF=[...AL],COMPF=[...COMP],alReal={},compReal={};
const chaveN=t=>t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
const empresaDe=(nome,cnpj)=>{
 const c=nome&&COMPF.find(c=>[c.nome,...c.vars].some(v=>chaveN(v)===chaveN(nome)));if(c)return c;
 const id=nome?'r-'+chaveN(nome).slice(0,40):SEMMONT;
 return compReal[id]=Object.assign(compReal[id]||{id,fiscal:'A definir'},{nome:nome||'Não identificada',vars:[],cnpj:cnpj||'—',reg:'A consultar',uf:'—',real:true})};
const derivar=()=>{const usadas=new Set(),reais=[];
 ST.forEach((s,i)=>{const e=state.est[s.n],{exp,mont,montNome,autor,reg,pasta,rrt,sit}=STO[i];Object.assign(s,{exp,mont,montNome,autor,reg,pasta,rrt,sit,real:null});if(!e)return;
  const v=k=>(e.campos.find(c=>c.k===k)||{}).v,c=empresaDe(v('montadora'),v('cnpj')),tem=k=>e.alertas.some(a=>a.k===k);usadas.add(c);
  Object.assign(s,{real:e,exp:v('expositor')||exp,mont:c.id,montNome:v('montadora')||c.nome,autor:v('autor')||'—',reg:v('registro')||'—',pasta:true,sit:v('registro')?'A consultar':'—',
   rrt:tem('rrt')?'Não':tem('atividade')||tem('estande')||tem('profissional')?'Divergente':state.docs.some(d=>d.n===s.n&&(d.tipo==='rrt'||d.tipo==='art'))?'Sim':'—'});
  e.alertas.forEach(a=>{const id=s.n+'-'+a.k;reais.push(alReal[id]=Object.assign(alReal[id]||{id,status:'aberto',just:'',emp:null,real:true},{n:s.n,rule:a.rule,sev:a.sev,tit:a.tit,ev:a.ev}))})});
 COMP.splice(0,COMP.length,...COMPF,...[...usadas].filter(c=>c.real));
 AL.splice(0,AL.length,...ALF.filter(a=>{const s=S(a.n);return !s.real||(a.emp&&a.emp===s.mont)}),...reais);
 AL.forEach(a=>{if(a.evf)a.ev=a.evf(COMP.find(c=>c.id===a.emp),AL.filter(x=>x.emp===a.emp).length)});
 retri()};

/* ---------- persistência local (só neste navegador) ---------- */
const DADOS='mc_dados_v1';
const snapshot=()=>({v:1,al:AL.map(a=>({id:a.id,status:a.status,just:a.just})),st:ST.map(s=>({n:s.n,conf:s.conf,notif:!!s.notif})),comp:COMP.map(c=>({id:c.id,fiscal:c.fiscal})),
 files:state.files,stats:state.stats,pend:state.pend,rules:state.rules,camps:state.camps,log:state.log,assist:state.assist,queue:state.queue,mkRule:!!state.mkRule});
const restore=d=>{if(!d||d.v!==1)return false;
 d.al.forEach(x=>{const a=AL.find(y=>y.id===x.id);if(a){a.status=x.status;a.just=x.just}});
 d.st.forEach(x=>{const s=S(x.n);if(s){s.conf=x.conf;s.notif=x.notif}});
 d.comp.forEach(x=>{const c=COMP.find(y=>y.id===x.id);if(c)c.fiscal=x.fiscal});
 ['files','stats','pend','rules','camps','log','assist','queue','mkRule'].forEach(k=>{if(d[k]!==undefined)state[k]=d[k]});
 retri();return true};
let saveT=null;
const persist=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{if(SRV)return MC.servidor.mudou();if(!MC.gravar(DADOS,snapshot()))console.warn('Não foi possível guardar os dados neste navegador.')},0)};
if(!SRV)try{restore(MC.ler(DADOS))}catch(e){console.warn('Dados guardados inválidos; usando a demonstração.',e);MC.apagar(DADOS)}
const log=(who,msg)=>{state.log.unshift([now(),who,msg]);persist()};


/* ---------- utilidades de interface ---------- */
state.mode='triagem';
const toast=m=>{const t=document.createElement('div');t.className='toast';t.textContent=m;$('#toasts').append(t);setTimeout(()=>t.remove(),3000)};
const ov=$('#ov'),dr=$('#drawer'),md=$('#modal');
const closeAll=()=>{ov.classList.remove('on');dr.classList.remove('on');md.classList.remove('on');dr.dataset.n='';dr.dataset.c='';dr.dataset.v=''};
const openDrawer=h=>{dr.innerHTML=h;dr.classList.add('on');ov.classList.add('on');dr.scrollTop=0;dr.querySelector('.x')?.focus()};
const openModal=h=>{delete md.dataset.resumo;md.innerHTML=h;md.classList.add('on');ov.classList.add('on');md.querySelector('textarea,input,select,button:not(.x)')?.focus()};
const closeModal=()=>{if(md.dataset.envio)return; /* envio em andamento: só o Cancelar fecha */
 md.classList.remove('on');if(!dr.classList.contains('on'))ov.classList.remove('on')};
ov.onclick=()=>{md.classList.contains('on')?closeModal():closeAll()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){md.classList.contains('on')?closeModal():closeAll()}});
const copy=(txt,msg)=>{try{navigator.clipboard.writeText(txt).then(()=>toast(msg||'Copiado'),()=>toast('Não foi possível copiar; selecione o texto'))}catch(e){toast('Não foi possível copiar; selecione o texto')}};
const SEVT={cri:'Crítico',duv:'Dúvida',reg:'Regular'};
const sev=t=>`<span class="sev sev-${t}">${SEVT[t]}</span>`;
const openA=()=>AL.filter(a=>a.status==='aberto');
const cnt=()=>({cri:ST.filter(s=>s.tri==='cri').length,duv:ST.filter(s=>s.tri==='duv').length,reg:ST.filter(s=>s.tri==='reg').length,pasta:ST.filter(s=>s.pasta).length});
const pl=(n,s,p)=>n+' '+(n===1?s:p);
const X='<button class="x" data-a="close" aria-label="Fechar">×</button>';
const MX='<button class="x" data-a="mclose" aria-label="Fechar">×</button>';
const kindOf=nm=>/\.zip$/i.test(nm)?'zip':/\.(jpe?g|png)$/i.test(nm)?'img':/\.pdf$/i.test(nm)?'pdf':/\.docx?$/i.test(nm)?'doc':'txt';

const baixar=(nome,txt,tipo)=>{try{const u=URL.createObjectURL(new Blob([txt],{type:tipo+';charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);toast('Arquivo baixado: '+nome)}catch(e){toast('Não foi possível baixar; use Copiar')}};
const resetModal=()=>{openModal(`<div class="dhead"><h2 style="margin:0">Reiniciar demonstração</h2>${MX}</div><p>Apaga as decisões, consultas e arquivos registrados neste navegador e volta aos dados fictícios iniciais. Não afeta outras pessoas.</p><div class="mfoot"><button class="btn" data-a="mclose">Cancelar</button><button class="btn danger" id="rsOk">Reiniciar</button></div>`);$('#rsOk').onclick=()=>{MC.apagar(DADOS);location.hash='';location.reload()}};
/* tela de erro: falha inesperada na interface */
let falhou=false;
const falha=e=>{console.error(e);if(falhou)return;falhou=true;closeAll();const v=$('#view');if(!v)return;
 v.innerHTML=`<div class="erro"><p class="erro-cod">Algo deu errado</p><h1>A tela não pôde ser exibida</h1><p class="mut">${SRV?'Tente recarregar a página.':'Pode ser um dado guardado neste navegador que ficou inconsistente. Tente recarregar; se o erro continuar, reinicie a demonstração.'}</p><div class="actions" style="justify-content:center;margin-top:20px"><button class="btn primary" onclick="location.reload()">Recarregar</button>${SRV?'':'<button class="btn" id="erroReset">Reiniciar demonstração</button>'}</div><details style="margin-top:20px;text-align:left"><summary>Detalhes técnicos</summary><pre class="mut" style="white-space:pre-wrap;font-size:13px">${esc(String(e&&e.stack||e))}</pre></details></div>`;
 const b=$('#erroReset');if(b)b.onclick=()=>{MC.apagar(DADOS);location.hash='';location.reload()}};
window.addEventListener('error',ev=>falha(ev.error||ev.message));
window.addEventListener('unhandledrejection',ev=>falha(ev.reason));

/* ---------- cabeçalho da campanha ---------- */
const campHead=active=>{const k=state.camps[0],p=state.pend.length;
return `<div class="chead"><div><a class="back" href="#campanhas">Campanhas</a><h1>${esc(k.nome)}</h1><p class="meta">${esc(k.tipo)} · ${esc(k.local)} · 18 a 21 mar 2027</p></div>
<div class="actions"><button class="btn" data-a="entrada">Adicionar arquivos</button><a class="btn" href="#vistoria">App de vistoria</a></div></div>
<nav class="tabs" aria-label="Seções da campanha">${[['visao','Visão geral'],['estandes','Estandes'],['empresas','Empresas'],['pendencias','Pendências e saídas'],['historico','Histórico']].map(([v,l])=>`<a href="#${v}"${active===v?' aria-current="page"':''}>${l}${v==='pendencias'&&p?` <span class="cnt">${p}</span>`:''}</a>`).join('')}</nav>`};

/* ---------- telas ---------- */
const V={};
V.campanhas=()=>{const c=cnt();return `<div class="ph"><h1>Campanhas</h1><button class="btn primary" data-a="newCamp">Nova campanha</button></div>
<div class="scroll"><table><thead><tr><th>Campanha</th><th>Tipo</th><th class="hide-sm">Local e período</th><th class="num">Unidades</th><th>Triagem</th><th class="hide-sm">Última atividade</th></tr></thead><tbody>
${state.camps.map((k,i)=>`<tr${i===0?' class="click" data-a="goCamp"':''}><td><b>${esc(k.nome)}</b><br><span class="mut">${esc(k.org)}</span></td><td>${esc(k.tipo)}</td><td class="hide-sm">${esc(k.local)}<br><span class="mut">${esc(k.datas)}</span></td><td class="num">${k.n}</td><td>${i===0?`<span class="t-cri">${c.cri} críticos</span> · <span class="t-duv">${c.duv} dúvidas</span> · ${c.reg} regulares`:'<span class="mut">Aguardando arquivos</span>'}</td><td class="hide-sm">${esc(k.last)}</td></tr>`).join('')}
</tbody></table></div>`};

V.visao=()=>{const c=cnt(),s=state.stats,oa=openA();
const criOpen=ST.filter(x=>x.tri==='cri'&&ALn(x.n).some(a=>a.status==='aberto')).length,duvOpen=ST.filter(x=>x.tri==='duv'&&ALn(x.n).some(a=>a.status==='aberto'&&!a.emp)).length;
const empOpen=[...new Set(oa.filter(a=>a.emp).map(a=>a.emp))].map(id=>({c:COMP.find(x=>x.id===id),al:oa.filter(a=>a.emp===id)}));
const assist=ST.flatMap(x=>consOf(x).filter(r=>r.assist&&!r.resp).map(r=>({n:x.n,f:r.fonte})));
const regs=ST.filter(x=>x.tri==='reg'&&x.conf!=='ok'&&!x.notif).length;
const accC=[...new Set(AL.filter(a=>a.status==='aceito').map(a=>S(a.n).mont))],mailReady=accC.filter(id=>!ST.filter(x=>x.mont===id&&ALn(x.n).some(a=>a.status==='aceito')).every(x=>x.notif));
const notified=accC.length-mailReady.length,decided=AL.filter(a=>a.status!=='aberto').length;
const acts=[];
if(criOpen)acts.push({t:`${pl(criOpen,'estande crítico aguarda','estandes críticos aguardam')} sua decisão`,d:'Cada alerta traz a evidência: carimbo, foto ou consulta. A decisão é sempre sua, com justificativa.',go:'<a class="btn primary" href="#estandes">Começar pelos críticos</a>',s:'<a class="btn sm" href="#estandes">Abrir</a>'});
empOpen.forEach(e=>acts.push({t:`${esc(e.c.nome)}: ${esc(e.al[0].tit.toLowerCase())}`,d:`Alerta da empresa, vale para ${pl(e.al.length,'estande','estandes')}. Uma decisão resolve todos.`,go:`<button class="btn primary" data-a="comp" data-c="${e.c.id}">Abrir empresa</button>`,s:`<button class="btn sm" data-a="comp" data-c="${e.c.id}">Abrir</button>`}));
if(duvOpen)acts.push({t:`${pl(duvOpen,'estande com dúvida','estandes com dúvida')} no documento`,d:'RRT divergente, registro não localizado ou foto sem estande.',go:'<a class="btn primary" href="#estandes">Ver dúvidas</a>',s:'<a class="btn sm" href="#estandes">Abrir</a>'});
if(assist.length)acts.push({t:`${pl(assist.length,'consulta assistida pendente','consultas assistidas pendentes')}`,d:[...new Set(assist.map(a=>a.f.split(' ·')[0]))].join(' e ')+', órgãos sem integração automática na PoC.',go:`<button class="btn primary" data-a="stand" data-n="${assist[0].n}">Registrar</button>`,s:`<button class="btn sm" data-a="stand" data-n="${assist[0].n}">Abrir</button>`});
if(state.pend.length)acts.push({t:`${pl(state.pend.length,'arquivo sem estande','arquivos sem estande')}`,d:'O sistema não teve confiança para encaixar. Sua correção pode virar regra.',go:'<a class="btn primary" href="#pendencias">Resolver</a>',s:'<a class="btn sm" href="#pendencias">Abrir</a>'});
if(regs)acts.push({t:`${pl(regs,'estande regular pronto','estandes regulares prontos')} para confirmar`,d:'Sem alertas: documentação, checklist e consultas conferem.',go:'<button class="btn primary" data-a="batchAll">Confirmar em lote</button>',s:'<button class="btn sm" data-a="batchAll">Confirmar</button>'});
if(mailReady.length)acts.push({t:`${pl(mailReady.length,'e-mail consolidado pronto','e-mails consolidados prontos')} para revisar`,d:'Um por empresa, com todos os estandes dela. Quem envia é você.',go:'<button class="btn primary" data-a="goOut">Ver e-mails</button>',s:'<button class="btn sm" data-a="goOut">Abrir</button>'});
const [m,...rest]=acts;
const flow=[[s.rec,'arquivos recebidos'],[s.dup,'duplicados removidos'],[s.enc,'encaixados em '+c.pasta+' estandes'],[AL.length,'alertas pelas 6 regras'],[decided,decided===1?'alerta decidido':'alertas decididos'],[notified,notified===1?'empresa notificada':'empresas notificadas']];
return campHead('visao')+`<div class="vg">
<div>
<section class="next">${m?`<h2>Comece por aqui</h2><p class="lead">${m.t}</p><p class="mut">${m.d}</p><div style="margin-top:16px">${m.go}</div>`:'<h2>Tudo em dia</h2><p class="lead">Nada pendente nesta campanha</p>'}</section>
${rest.length?`<section><h2>Depois disso</h2><ul class="todo">${rest.map(x=>`<li><div><b style="font-weight:500">${x.t}</b><p>${x.d}</p></div>${x.s}</li>`).join('')}</ul></section>`:''}
</div>
<aside class="side">
<section><h3>Triagem da campanha</h3><div class="stack3" role="img" aria-label="${c.cri} críticos, ${c.duv} dúvidas, ${c.reg} regulares"><i style="width:${c.cri/40*100}%;background:var(--cri)"></i><i style="width:${c.duv/40*100}%;background:#D9A23A"></i><i style="width:${c.reg/40*100}%;background:#5FAE8C"></i></div>
<ul class="nums"><li><span class="sev sev-cri">Críticos</span><b>${c.cri}</b></li><li><span class="sev sev-duv">Dúvidas</span><b>${c.duv}</b></li><li><span class="sev sev-reg">Regulares</span><b>${c.reg}</b></li><li><span class="mut">Só foto, sem documentação</span><b>${40-c.pasta}</b></li></ul></section>
<section><h3>Andamento</h3><ul class="nums">${flow.map(f=>`<li><span class="mut">${f[1]}</span><b>${f[0]}</b></li>`).join('')}</ul><p style="font-size:14px;margin-top:8px"><button class="btn link" data-a="dups">Ver duplicados</button></p></section>
<section><h3>Atividade recente</h3><ul class="feed">${state.log.slice(0,3).map(l=>`<li>${esc(l[2])}<span class="mut">${esc(l[1])} · ${esc(l[0].replace('hoje, ',''))}</span></li>`).join('')}</ul><p style="font-size:14px;margin-top:6px"><a href="#historico">Histórico completo</a></p></section>
</aside></div>`};
const motivo=s=>{const t=[...new Set(ALn(s.n).filter(a=>a.status!=='descartado').map(a=>a.tit))];return t.length?t.map(esc).join('<br>'):'<span class="mut">Sem alertas</span>'};
const triRow=s=>`<tr class="click" data-a="stand" data-n="${s.n}"><td class="num"><b>${s.n}</b></td><td>${esc(s.exp)}<br><span class="mut">${esc(s.montNome)}</span></td><td>${motivo(s)}</td><td class="hide-sm">${stOf(s)}${s.pasta?'':'<br><span class="mut">só foto da vistoria</span>'}</td><td class="r"><button class="btn sm" data-a="stand" data-n="${s.n}">Abrir</button></td></tr>`;
const triTbl=list=>list.length?`<div class="scroll"><table class="tri"><colgroup><col style="width:64px"><col style="width:30%"><col><col class="hide-sm" style="width:20%"><col style="width:88px"></colgroup><thead><tr><th class="num">Nº</th><th>Expositor e montadora</th><th>Motivo</th><th class="hide-sm">Status</th><th></th></tr></thead><tbody>${list.map(triRow).join('')}</tbody></table></div>`:'<p class="empty">Nenhum estande.</p>';

const selo=s=>s.real?'<span class="selo">lido dos arquivos</span>':'';
const kCard=s=>{const al=ALn(s.n).filter(a=>a.status!=='descartado'),t=[...new Set(al.map(a=>a.tit))],st=stOf(s);
return `<button class="kcard" data-a="stand" data-n="${s.n}"><span><b>${s.n}</b> ${esc(s.exp)} ${selo(s)}</span><span class="mut kmont">${esc(s.montNome)}</span><span class="kmot">${t.map(esc).join('<br>')}</span>${st!=='Em análise'?`<span class="kst">${st}${s.pasta?'':' · só foto'}</span>`:''}</button>`};
const kReg=s=>`<button class="kcard krow" data-a="stand" data-n="${s.n}"><span><b>${s.n}</b> ${esc(s.exp)} ${selo(s)}</span><span class="mut">${s.conf==='ok'?'Confirmado':s.notif?'Notificado':''}</span></button>`;
V.estandes=()=>{const by=t=>ST.filter(s=>s.tri===t).sort((a,b)=>a.n-b.n),regs=by('reg'),abertos=regs.filter(s=>s.conf!=='ok'&&!s.notif),p=state.pend.length;
const seg=`<div class="seg" role="group" aria-label="Modo de visualização"><button data-a="mode" data-m="triagem" aria-pressed="${state.mode==='triagem'}">Triagem</button><button data-a="mode" data-m="planilha" aria-pressed="${state.mode==='planilha'}">Planilha</button></div>`;
if(state.mode==='planilha')return campHead('estandes')+planilha(seg);
const col=(t,nome,list,top,fn)=>`<section class="kcol kcol-${t}"><h2 class="t-${t}">${nome} <span class="kn">${list.length}</span></h2>${top||''}<div class="kcards">${list.length?list.map(fn).join(''):'<p class="empty">Nenhum estande.</p>'}</div></section>`;
return campHead('estandes')+`<div class="toolbar">${seg}<span class="mut" style="font-size:14px;margin-left:auto">40 estandes${p?` · <a href="#pendencias">${pl(p,'arquivo sem estande','arquivos sem estande')}</a>`:''}</span></div>
<div class="kanban">
${col('cri','Críticos',by('cri'),'',kCard)}
${col('duv','Dúvidas',by('duv'),'',kCard)}
${col('reg','Regulares',regs,abertos.length?`<button class="btn primary" data-a="batchAll" style="width:100%;margin-bottom:10px">Confirmar ${abertos.length} em lote</button>`:'<p class="mut" style="font-size:14px;margin-bottom:10px">Todos confirmados.</p>',kReg)}
</div>`};
const planilha=seg=>{let rows=ST.slice();const q=state.uq.toLowerCase();
if(q)rows=rows.filter(s=>(s.n+' '+s.exp+' '+s.montNome+' '+s.autor).toLowerCase().includes(q));
if(state.uf==='sempasta')rows=rows.filter(s=>!s.pasta);else if(state.uf.startsWith('st:'))rows=rows.filter(s=>stOf(s)===state.uf.slice(3));else if(state.uf!=='todas')rows=rows.filter(s=>s.tri===state.uf);
rows.sort((a,b)=>(a.n-b.n)*state.us);
const opts=[['todas','Todos'],['cri','Críticos'],['duv','Dúvidas'],['reg','Regulares'],['sempasta','Sem pasta'],['st:Recebido','Recebidos'],['st:Em análise','Em análise'],['st:Com pendência','Com pendência'],['st:Notificado','Notificados'],['st:Concluído','Concluídos']];
return `<div class="toolbar">${seg}<label for="uq" class="mut" style="position:absolute;left:-9999px">Buscar</label><input id="uq" placeholder="Buscar estande, expositor, empresa ou autor" value="${esc(state.uq)}"><label for="uf" style="position:absolute;left:-9999px">Filtrar</label><select id="uf">${opts.map(o=>`<option value="${o[0]}"${state.uf===o[0]?' selected':''}>${o[1]}</option>`).join('')}</select><button class="btn" data-a="sort">Nº ${state.us>0?'crescente':'decrescente'}</button><button class="btn" data-a="csv">Exportar CSV</button></div>
<div class="scroll" style="margin-top:12px"><table><thead><tr><th class="num">Nº</th><th>Expositor</th><th>Montadora</th><th>Autor do projeto</th><th>RRT de projeto</th><th>Registro do autor</th><th>Triagem</th><th>Status</th></tr></thead><tbody>
${rows.length?rows.map(s=>`<tr class="click" data-a="stand" data-n="${s.n}"><td class="num"><b>${s.n}</b></td><td>${esc(s.exp)}</td><td>${esc(s.montNome)}</td><td>${esc(s.autor)}</td><td${s.rrt==='Não'?' class="t-cri"':s.rrt==='Divergente'?' class="t-duv"':''}>${s.rrt}</td><td${s.sit!=='Ativo'&&s.sit!=='—'&&s.sit!=='A consultar'?' class="t-cri"':''}>${s.sit}</td><td>${sev(s.tri)}</td><td>${stOf(s)}</td></tr>`).join(''):'<tr><td colspan="8" class="empty">Nenhum estande encontrado.</td></tr>'}
</tbody></table></div>`};

V.empresas=()=>campHead('empresas')+(SRV?'<div class="toolbar"><button class="btn" data-a="cnpj">Consultar CNPJ na Receita</button></div>':'')+`<div class="scroll" style="margin-top:16px"><table><thead><tr><th>Empresa</th><th>Registro</th><th class="num">Estandes</th><th>Alertas em aberto</th><th class="hide-sm">Fiscal responsável</th></tr></thead><tbody>
${COMP.map(c=>{const sts=ST.filter(s=>s.mont===c.id),al=AL.filter(a=>S(a.n).mont===c.id&&a.status==='aberto'),w=al.reduce((m,a)=>SEV[a.sev]>SEV[m]?a.sev:m,'reg');
return `<tr class="click" data-a="comp" data-c="${c.id}"><td><b>${esc(c.nome)}</b>${c.vars.length?`<br><span class="mut">também como ${c.vars.map(esc).join(', ')}</span>`:''}</td><td>${esc(c.reg)}</td><td class="num">${sts.length}</td><td>${al.length?`<span class="sev sev-${w}">${al.length}</span>`:'<span class="mut">Nenhum</span>'}</td><td class="hide-sm">${esc(c.fiscal)}</td></tr>`}).join('')}
</tbody></table></div>`;

V.pendencias=()=>{const acc=AL.filter(a=>a.status==='aceito'),byC={};acc.forEach(a=>{const k=S(a.n).mont;(byC[k]=byC[k]||[]).push(a)});
const tab=`<div class="toolbar"><div class="seg" role="group" aria-label="Pendências ou saídas"><button data-a="tab" data-t="pend" aria-pressed="${state.tab==='pend'}">Arquivos sem estande (${state.pend.length})</button><button data-a="tab" data-t="out" aria-pressed="${state.tab==='out'}">Relatório e e-mails</button></div></div>`;
if(state.tab==='pend')return campHead('pendencias')+tab+(state.pend.length?`<p class="mut" style="margin-top:16px">O sistema não teve confiança suficiente para saber o estande destes arquivos.</p>
<div class="scroll"><table style="margin-top:8px"><thead><tr><th>Arquivo</th><th>Estande</th><th></th></tr></thead><tbody>${state.pend.map((p,i)=>`<tr><td><b>${esc(p.nm)}</b><br><span class="mut">${esc(p.path)}${p.sug?` · sugestão: estande ${p.sug}`:''}</span></td><td><label for="ps${i}" style="position:absolute;left:-9999px">Estande para ${esc(p.nm)}</label><select id="ps${i}" style="min-height:40px;border:1px solid #C9CDD2;border-radius:6px;padding:6px;background:#fff;max-width:240px"><option value="">Escolher</option>${ST.map(s=>`<option value="${s.n}"${p.sug===s.n?' selected':''}>${s.n} · ${esc(s.exp)}</option>`).join('')}</select></td><td class="r"><button class="btn sm primary" data-a="assoc" data-i="${i}">Associar</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="empty">Nenhum arquivo aguardando estande.</p>')+
`<label class="toggle" style="margin-top:16px"><input type="checkbox" id="mkRule" ${state.mkRule?'checked':''}>Usar minhas correções como regra para os próximos arquivos desta campanha</label>${state.rules.length?`<p class="mut" style="font-size:14px;margin-top:6px">Regras criadas: ${state.rules.map(esc).join(' · ')}</p>`:''}`;
return campHead('pendencias')+tab+(acc.length?`<section style="margin-top:20px"><div class="ph" style="margin:0"><div><h3>Relatório da campanha</h3><p class="mut">${pl(acc.length,'alerta aceito','alertas aceitos')}, com evidências e justificativas.</p></div><button class="btn" data-a="report">Ver rascunho</button></div></section>
<section><h3>E-mails consolidados, um por empresa</h3><div class="scroll"><table><thead><tr><th>Empresa</th><th>Estandes</th><th>Situação</th><th></th></tr></thead><tbody>${Object.keys(byC).map(k=>{const c=COMP.find(x=>x.id===k),ns=[...new Set(byC[k].map(a=>a.n))],env=ns.every(n=>S(n).notif);return `<tr><td><b>${esc(c.nome)}</b></td><td>${ns.join(', ')}</td><td>${env?'Enviado':'<span class="mut">Rascunho</span>'}</td><td class="r"><button class="btn sm" data-a="mail" data-c="${k}">Ver e-mail</button></td></tr>`}).join('')}</tbody></table></div><p class="mut" style="font-size:14px;margin-top:8px">A ferramenta prepara o texto. Quem envia é a fiscal, pelo e-mail da fiscalização.</p></section>`
:`<p class="empty">Nenhum alerta aceito ainda. Aceite alertas em <a href="#estandes">Estandes</a> para gerar o relatório e os e-mails.</p>`)};

V.erro=()=>`<div class="erro"><p class="erro-cod">Erro 404</p><h1>Página não encontrada</h1><p class="mut">O endereço <code>#${esc(location.hash.slice(1))}</code> não existe neste protótipo.</p><div class="actions" style="justify-content:center;margin-top:20px"><a class="btn primary" href="#visao">Ir para a campanha</a><a class="btn" href="#campanhas">Ver campanhas</a></div></div>`;

V.historico=()=>campHead('historico')+`<p class="mut" style="margin-top:16px">Registro de todas as ações e consultas. Nada é apagado.</p><div class="scroll"><table style="margin-top:8px"><thead><tr><th>Quando</th><th>Quem</th><th>O quê</th></tr></thead><tbody>${state.log.map(l=>`<tr><td style="white-space:nowrap">${esc(l[0])}</td><td>${esc(l[1])}</td><td>${esc(l[2])}</td></tr>`).join('')}</tbody></table></div>`;

V.vistoria=()=>{const s=S(+state.vst),al=ALn(s.n).filter(a=>a.status!=='descartado').sort((a,b)=>SEV[b.sev]-SEV[a.sev]),shot=state.vres&&state.vres.n===s.n?state.vres:null;
const R=!s.pasta?{c:'t-duv',t:'Sem pasta',d:'Nenhum documento recebido para este estande. A foto vai para Pendências.'}:al.length?{c:al[0].sev==='cri'?'t-cri':'t-duv',t:al[0].tit,d:al[0].ev}:{c:'t-reg',t:'Sem divergências',d:'A documentação recebida confere com o checklist e as consultas.'};
return `<a href="#visao" style="font-size:14px;text-decoration:none">${esc(state.camps[0].nome)}</a><h1>App de vistoria</h1><p class="mut" style="margin-top:4px">Versão de celular. A documentação já foi processada antes da vistoria.</p>
<div class="phone"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>Vistoria · ${esc(state.camps[0].nome)}</b><span class="${state.offline?'t-duv':'t-reg'}" style="font-size:14px">${state.offline?'Sem internet':'Online'}</span></div>
<div><label for="vst" style="font-size:14px;font-weight:500">Estande</label><select id="vst">${ST.map(x=>`<option value="${x.n}"${x.n===s.n?' selected':''}>${x.n} · ${esc(x.exp)}</option>`).join('')}</select></div>
<div class="res"><span class="mut" style="font-size:13px">O que a documentação diz</span><b class="${R.c}">${esc(R.t)}</b><p style="font-size:14px;margin-top:4px">${esc(R.d)}</p>${al.length>1?`<p class="mut" style="font-size:13px;margin-top:4px">e mais ${pl(al.length-1,'alerta','alertas')}</p>`:''}${shot?`<p style="font-size:13px;margin-top:8px">${shot.q?'Foto na fila de envio':'Foto enviada'} · ${esc(shot.t)}</p>`:''}</div>
<button class="btn primary" data-a="snap" style="min-height:50px">Fotografar estande</button>
<label class="toggle"><input type="checkbox" id="offl" ${state.offline?'checked':''}>Simular sem internet</label>
<div><div style="display:flex;justify-content:space-between;font-size:14px"><b>Fila de envio</b><span class="mut">${pl(state.queue.length,'foto','fotos')}</span></div>${state.queue.map(q=>`<div class="mut" style="font-size:13px">IMG_vistoria_${q.n}.jpg · ${esc(q.t)}</div>`).join('')}${state.queue.length&&!state.offline?'<button class="btn sm" data-a="send" style="margin-top:6px">Sincronizar agora</button>':''}</div></div>
<p class="mut" style="font-size:13px;text-align:center;margin-top:12px">Para testar: 112 (sem pasta), 104 (crítico), 115 (dúvida), 101 (regular).</p>`};

/* ---------- entrada de arquivos (painel lateral) ---------- */
const entradaDrawer=()=>{const s=state.stats,p=state.pend.length;
return `<div class="dhead"><h2 style="margin:0">Adicionar arquivos</h2>${X}</div><p class="mut">Solte pastas, ZIP ou arquivos avulsos, ou cole um link. O caminho original de cada arquivo fica guardado: ele é a melhor pista de qual estande é qual.</p>
<label id="drop" for="fileIn" class="drop" style="margin-top:16px"><b>Arraste arquivos ou uma pasta para cá</b><br><span class="mut" style="font-size:14px">ou clique para escolher · PDF, DOCX, TXT, JPG, PNG, ZIP · até 100 MB</span></label>
<input type="file" id="fileIn" multiple style="position:absolute;left:-9999px">
${SRV?'<p style="margin-top:8px"><button class="btn sm" type="button" id="pastaBtn">Escolher uma pasta</button><input type="file" id="pastaIn" webkitdirectory multiple hidden></p>':''}<form id="linkF" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px"><label for="linkIn" style="position:absolute;left:-9999px">Link da pasta</label><input id="linkIn" placeholder="Link da pasta no Drive, OneDrive ou Dropbox" style="flex:1 1 260px;min-height:40px;border:1px solid #C9CDD2;border-radius:6px;padding:6px 10px"><button class="btn">Importar link</button></form>
<section style="margin-top:28px"><h3>Processamento</h3><p class="mut" style="font-size:14px">Regras locais, sem IA externa.</p>
<div class="kv"><span><b>${s.rec}</b> recebidos</span><span><b>${s.uni}</b> únicos</span><span><b>${s.dup}</b> duplicados <button class="btn link" data-a="dups">ver</button></span><span><b>${s.enc}</b> encaixados</span><span${p?' class="t-duv"':''}><b>${p}</b> sem estande${p?` <a href="#pendencias">resolver</a>`:''}</span></div></section>
<section><h3>Recebidos nesta sessão</h3><div class="files">${state.files.length?state.files.map((f,i)=>`<div><span class="nm"><b>${esc(f.nm)}</b><br><span class="mut">${esc(f.sub)}</span></span><span>${f.st==='proc'?'<span class="mut">processando…</span>':f.st==='pend'?'<span class="t-duv">sem estande</span>':esc(f.dest)}</span></div>`).join(''):'<p class="empty">Nenhum arquivo nesta sessão.</p>'}</div></section>`};

/* ---------- painel do estande ---------- */
const docPrev=(f,s,n)=>{if(f[6]==='real')return `<div class="trecho"><p>${esc(f[4]).replace(esc(f[1]),m=>`<mark>${m}</mark>`)}</p></div><p style="margin-top:8px"><a class="btn sm" href="${MC.servidor.arquivo(f[7])}">Baixar o arquivo</a></p>`;const hl='fill="#FEF3C7" stroke="#D97706" stroke-width="2"',ff='font-family="Inter,sans-serif"',box='style="width:100%;height:auto;border:1px solid var(--line);border-radius:6px;background:#fff"';
 if(f[2]==='—')return `<p class="note">Nenhum RRT de projeto entre os documentos da pasta deste estande.</p>`;
 if(f[6]==='car'){const reg=f[0]==='Nº de registro';
  return `<svg viewBox="0 0 400 290" role="img" aria-label="Prancha fictícia do estande ${n}, com o carimbo destacado" ${box}><rect x="8" y="8" width="384" height="274" fill="none" stroke="#374151" stroke-width="1.5"/>
<g stroke="#9CA3AF" fill="none" stroke-width="1.2"><rect x="30" y="30" width="190" height="150"/><path d="M30 120H120V180M120 30V90H220M160 90V180"/><rect x="45" y="45" width="40" height="22"/><rect x="140" y="140" width="60" height="25"/><path d="M30 200H220M30 196V204M220 196V204"/></g>
<text x="125" y="215" font-size="9" fill="#6B7280" text-anchor="middle" ${ff}>6,00 m</text><text x="30" y="250" font-size="10" fill="#374151" ${ff}>PLANTA BAIXA · ESTANDE ${n}</text>
<rect x="238" y="186" width="146" height="88" ${reg?'fill="#fff" stroke="#374151"':hl}/>${reg?`<rect x="239" y="228" width="144" height="20" ${hl}/>`:''}
<path d="M238 206H384M238 228H384M238 248H384" stroke="#374151" stroke-width=".8"/>
<g ${ff} font-size="8.5" fill="#1F2328"><text x="244" y="200">PROJETO: Estande ${n}</text><text x="244" y="220">AUTOR: Arq. ${esc(s.autor)}</text><text x="244" y="241">REGISTRO: CAU ${esc(s.reg)}</text><text x="244" y="263">ESCALA 1:50 · FOLHA 01/03</text></g></svg>`}
 if(f[6]==='logo')return `<svg viewBox="0 0 400 225" role="img" aria-label="Slide fictício com a logomarca destacada" ${box}><rect x="14" y="12" width="132" height="36" ${hl}/><text x="24" y="35" font-size="13" font-weight="600" ${ff} fill="#1F2328">${esc(f[4])}</text><text x="16" y="92" font-size="16" font-weight="600" ${ff} fill="#1F2328">Proposta de estande</text><text x="16" y="112" font-size="10.5" ${ff} fill="#6B7280">${esc(s.exp)} · Feira Fictícia 2027</text><rect x="222" y="68" width="160" height="124" fill="#F3F4F6"/><path d="M16 140H180M16 158H160M16 176H170" stroke="#E5E7EB" stroke-width="7"/></svg>`;
 const tit=f[0]==='Montadora'?'TERMO DE RESPONSABILIDADE':'REGISTRO DE RESPONSABILIDADE TÉCNICA';
 return `<svg viewBox="0 0 400 290" role="img" aria-label="Documento fictício com o trecho de origem destacado" ${box}><text x="24" y="36" font-size="11" font-weight="600" ${ff} fill="#1F2328">${tit}</text><path d="M24 62H376M24 80H330M24 98H360" stroke="#E5E7EB" stroke-width="7"/><rect x="20" y="112" width="360" height="24" ${hl}/><text x="28" y="128" font-size="9.5" ${ff} fill="#713F12">${esc(f[4])}</text><path d="M24 156H370M24 174H300M24 192H350M24 210H260" stroke="#E5E7EB" stroke-width="7"/><path d="M230 258H370" stroke="#9CA3AF"/><text x="300" y="272" font-size="8" text-anchor="middle" ${ff} fill="#6B7280">assinatura</text></svg>`};

/* arquivos realmente enviados ao servidor */
const TIPOS={planta:'Planta',rrt:'RRT',art:'ART',termo:'Termo',outro:'Outro documento'};
const leitura=d=>({ok:TIPOS[d.tipo],ocr:TIPOS[d.tipo]+' (OCR)',lendo:'lendo…',vazio:'sem texto legível',nao_suportado:'formato não lido'})[d.lei]||'não foi possível ler';
const docsEnv=n=>{const ds=state.docs.filter(d=>d.n===n);return ds.length?`<section><h3>Arquivos enviados (${ds.length})</h3><p class="mut" style="font-size:14px;margin-bottom:6px">Guardados no servidor. Os dados e alertas deste estande vêm da leitura deles.</p><ul class="check">${ds.map(d=>`<li><span><a href="${MC.servidor.arquivo(d.id)}">${esc(d.nm)}</a><br><span class="mut" style="font-size:13px">${esc(d.path)}</span></span><span class="mut">${leitura(d)}${d.dup?' · cópia':''}</span></li>`).join('')}</ul></section>`:''};
const standDrawer=(n,fsel)=>{const s=S(n),c=COMP.find(x=>x.id===s.mont),al=ALn(n).sort((a,b)=>SEV[b.sev]-SEV[a.sev]),fi=fsel??0;
const docs=s.pasta&&!s.real?[['planta_estande_'+n+'.pdf','Prancha'],['apresentacao_'+n+'.pdf','Slide'],...(s.rrt!=='Não'?[['rrt_'+n+'.pdf',s.rrt==='Divergente'?'RRT de execução':'RRT de projeto']]:[]),['termo_'+n+'.docx','Termo de responsabilidade']]:[];
const fields=s.real?s.real.campos.map(c=>[c.rotulo,c.v,c.doc,'p. '+c.pag,c.trecho,c.ocr?'média (OCR)':'alta','real',c.arq]):s.pasta?[['Autor do projeto',s.autor,'planta_estande_'+n+'.pdf','p. 1, carimbo','Arq. '+s.autor+' · CAU '+s.reg,n===106?'média':'alta','car'],['Nº de registro',s.reg,'planta_estande_'+n+'.pdf','p. 1, carimbo','CAU '+s.reg,'alta','car'],['Logomarca','Studio '+s.autor.split(' ')[1],'apresentacao_'+n+'.pdf','p. 1, logomarca','STUDIO '+s.autor.split(' ')[1].toUpperCase(),'média','logo'],['Montadora',s.montNome,'termo_'+n+'.docx','p. 1, linha 4','Montadora responsável: '+s.montNome+' · CNPJ '+c.cnpj,'alta','txt'],['RRT de projeto',s.rrt==='Não'?'Não encontrado':s.rrt==='Divergente'?'Execução (diverge)':'SI'+(n*1913)+'I00CT001',s.rrt==='Não'?'—':'rrt_'+n+'.pdf','p. 1','Modalidade: '+(s.rrt==='Divergente'?'Execução':'Projeto'),'alta','txt']]:[];
const f=fields[fi];
/* campos ligados a cada regra: ficam com a cor do alerta aberto */
const FREG={1:['RRT de projeto','RRT ou ART'],2:['Montadora'],3:['Montadora'],4:['RRT de projeto','RRT ou ART','Atividade do RRT'],5:['Autor do projeto','Nº de registro'],6:['Nº de registro']};
const fs=r=>{const sv=al.filter(a=>a.status!=='descartado'&&(FREG[a.rule]||[]).includes(r)).map(a=>a.sev);return sv.includes('cri')?' f-cri':sv.includes('duv')?' f-duv':''};
const chk=RULES.map((r,i)=>{const a=al.find(x=>x.rule===i+1&&x.status!=='descartado');return [r,a?(a.sev==='cri'?'<span class="t-cri">Divergente</span>':'<span class="t-duv">Verificar</span>'):(s.real&&(i===1||i===2)?'<span class="mut">Depende de consulta</span>':!s.pasta&&i!==4?'<span class="mut">Sem dados</span>':'<span class="t-reg">Confere</span>'),a?' f-'+a.sev:'']});
return `<div class="dhead"><div><h2 style="margin:0">Estande ${n} · ${esc(s.exp)}</h2><p class="mut" style="margin-top:2px">${sev(s.tri)} · ${stOf(s)} · montadora ${esc(s.montNome)} · fiscal ${esc(c.fiscal)}</p></div>${X}</div>
${al.length?`<section style="margin-top:20px"><h3>Alertas</h3>${al.map(a=>`<div class="alert ${a.sev==='cri'?'t-cri':'t-duv'}"><span class="sev">${esc(a.tit)}</span> <span class="mut" style="font-size:13px">· regra ${a.rule}${a.status!=='aberto'?' · '+a.status:''}</span><p style="font-size:14px;margin-top:2px">${esc(a.ev)}</p>${a.status==='aberto'?(a.emp?`<p style="font-size:14px;margin-top:6px"><span class="mut">Alerta da empresa, vale para todos os estandes dela.</span> <button class="btn link" data-a="comp" data-c="${a.emp}">Decidir no cartão da empresa</button></p>`:`<div class="actions" style="margin-top:8px"><button class="btn sm primary" data-a="dec" data-id="${a.id}" data-d="aceito">Aceitar</button><button class="btn sm danger" data-a="dec" data-id="${a.id}" data-d="descartado">Descartar</button></div>`):`<p class="mut" style="font-size:13px;margin-top:4px">Justificativa: ${esc(a.just)}</p>`}</div>`).join('')}</section>`:''}
${s.real&&!f?'<section><h3>Campos extraídos</h3><p class="note">Nenhum dado reconhecido nos arquivos deste estande.</p></section>':s.pasta?`<section><h3>Campos extraídos</h3>${s.real?'<p class="mut" style="font-size:14px;margin-bottom:8px">Lidos dos arquivos enviados, por regras e sem IA externa.</p>':''}<div class="row2"><div>${fields.map((x,i)=>`<button class="field${fs(x[0])}" data-a="field" data-n="${n}" data-f="${i}" aria-pressed="${i===fi}"><span class="mut" style="font-size:13px">${x[0]} · confiança ${x[5]}</span><br><b style="font-weight:500">${esc(x[1])}</b></button>`).join('')}</div><div><p class="mut" style="font-size:13px;margin-bottom:6px">Origem: ${esc(f[2])}, ${f[3]}</p>${docPrev(f,s,n)}</div></div></section>`:`<section style="margin-top:20px"><p class="note">Sem pasta de documentos. Existe apenas a foto da vistoria deste estande.</p></section>`}
<section><h3>Checklist das 6 infrações</h3><ul class="check chk">${chk.map(x=>`<li class="${x[2]}"><span>${x[0]}</span>${x[1]}</li>`).join('')}</ul></section>
${docsEnv(n)}
${s.pasta&&!s.real?`<section><h3>Documentos (${docs.length})</h3><ul class="check">${docs.map(d=>`<li><span>${esc(d[0])}</span><span class="mut">${d[1]}</span></li>`).join('')}</ul></section>`:''}
<section><h3>Consultas às bases</h3><p class="mut" style="font-size:14px;margin-bottom:6px">Cada consulta guarda data, hora, fonte, resposta e a captura da tela. CREA de outros estados e CFT são consultas assistidas.</p><div class="scroll"><table><thead><tr><th>Fonte</th><th>Consulta</th><th>Resposta</th><th>Quando</th><th></th></tr></thead><tbody>
${consOf(s).map(r=>`<tr><td>${esc(r.fonte)}<br><span class="mut" style="font-size:13px">${r.modo}</span></td><td>${esc(r.q)}</td><td>${r.resp?esc(r.resp):'<span class="t-duv">Pendente</span>'}</td><td style="white-space:nowrap">${r.quando?esc(r.quando):'—'}${r.quem?`<br><span class="mut" style="font-size:13px">${esc(r.quem)}</span>`:''}</td><td class="r">${r.resp?`<button class="btn sm" data-a="ev" data-n="${s.n}" data-k="${r.k}">Evidência</button>`:`<button class="btn sm primary" data-a="assist" data-n="${s.n}" data-k="${r.k}">Registrar</button>`}</td></tr>`).join('')}
</tbody></table></div></section>`};

/* ---------- painel da empresa ---------- */
const compDrawer=id=>{const c=COMP.find(x=>x.id===id),sts=ST.filter(s=>s.mont===id),al=AL.filter(a=>S(a.n).mont===id),ca=AL.filter(a=>a.emp===id&&a.status==='aberto'),hasAcc=al.some(a=>a.status==='aceito');
return `<div class="dhead"><div><h2 style="margin:0">${esc(c.nome)}</h2><p class="mut" style="margin-top:2px">CNPJ ${c.real?'':'fictício '}${esc(c.cnpj)} · sede ${c.uf} · ${esc(c.reg)}${c.vars.length?' · também aparece como '+c.vars.map(esc).join(', '):''}</p></div>${X}</div>
${ca.length?`<section style="margin-top:20px"><div class="alert ${ca[0].sev==='cri'?'t-cri':'t-duv'}"><span class="sev">${esc(ca[0].tit)}</span><p style="font-size:14px;margin-top:2px">${esc(ca[0].ev)}</p><p class="mut" style="font-size:14px;margin-top:6px">Vale para ${pl(ca.length,'estande','estandes')} (${ca.map(a=>a.n).join(', ')}). Uma decisão, uma justificativa.</p><div class="actions" style="margin-top:8px"><button class="btn sm primary" data-a="decAll" data-c="${id}" data-d="aceito">Aceitar para ${ca.length}</button><button class="btn sm danger" data-a="decAll" data-c="${id}" data-d="descartado">Descartar para ${ca.length}</button></div></div></section>`:''}
<section style="margin-top:20px"><div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center"><label for="fz" style="font-weight:500">Fiscal responsável</label><select id="fz" data-c="${id}" style="min-height:40px;border:1px solid #C9CDD2;border-radius:6px;padding:6px;background:#fff">${(FISC.includes(c.fiscal)?FISC:[c.fiscal,...FISC]).map(f=>`<option${f===c.fiscal?' selected':''}>${f}</option>`).join('')}</select><button class="btn primary" style="margin-left:auto" data-a="mail" data-c="${id}"${hasAcc?'':' disabled'}>E-mail consolidado</button></div>${hasAcc?'':'<p class="mut" style="font-size:14px;margin-top:6px">Aceite ao menos um alerta desta empresa para gerar o e-mail.</p>'}</section>
<section><h3>Estandes (${sts.length})</h3><div class="scroll"><table><tbody>${sts.map(s=>`<tr class="click" data-a="stand" data-n="${s.n}"><td class="num" style="width:56px"><b>${s.n}</b></td><td>${esc(s.exp)}<br><span class="mut" style="font-size:13px">como “${esc(s.montNome)}”</span></td><td>${sev(s.tri)}</td><td class="hide-sm">${stOf(s)}</td></tr>`).join('')}</tbody></table></div></section>`};

/* ---------- decisões ---------- */
const redrawer=()=>{if(!dr.classList.contains('on'))return;const y=dr.scrollTop;if(dr.dataset.n)dr.innerHTML=standDrawer(+dr.dataset.n);else if(dr.dataset.c){dr.innerHTML=compDrawer(dr.dataset.c);bindFz()}else if(dr.dataset.v==='entrada'){dr.innerHTML=entradaDrawer();bindEntrada()}dr.scrollTop=y};
const decide=(ids,d)=>{const as=[].concat(ids).map(i=>AL.find(x=>String(x.id)===String(i))),a=as[0],many=as.length>1;
openModal(`<div class="dhead"><h2 style="margin:0">${d==='aceito'?'Aceitar':'Descartar'} alerta · ${many?pl(as.length,'estande','estandes'):'estande '+a.n}</h2>${MX}</div>
<div class="note"><b>${esc(a.tit)}</b><br>${esc(a.ev)}${many?`<br><span class="mut">Estandes: ${as.map(x=>x.n).join(', ')}</span>`:''}</div>
<label for="just">Justificativa (obrigatória)</label><textarea id="just" rows="3" placeholder="${d==='aceito'?'Ex.: evidência confere com a foto e o carimbo':'Ex.: RRT apresentado no local pela montadora'}"></textarea>
<div class="mfoot"><button class="btn" data-a="mclose">Cancelar</button><button class="btn ${d==='aceito'?'primary':'danger'}" id="okDec" disabled>${d==='aceito'?'Aceitar':'Descartar'}</button></div>`);
const t=$('#just'),b=$('#okDec');t.oninput=()=>{b.disabled=t.value.trim().length<5};
b.onclick=()=>{as.forEach(x=>{x.status=d;x.just=t.value.trim()});retri();log(USER,(d==='aceito'?'Aceitou':'Descartou')+' o alerta "'+a.tit+'" '+(many?'para '+as.length+' estandes ('+as.map(x=>x.n).join(', ')+')':'do estande '+a.n)+': '+t.value.trim());toast(many?as.length+' alertas '+(d==='aceito'?'aceitos':'descartados'):'Alerta '+(d==='aceito'?'aceito':'descartado'));closeModal();redrawer();rerender()}};
const bindFz=()=>{const fz=$('#fz');if(fz)fz.onchange=()=>{const c=COMP.find(x=>x.id===fz.dataset.c);c.fiscal=fz.value;log(USER,c.nome+' atribuída a '+c.fiscal);toast(c.nome+' agora com '+c.fiscal);rerender()}};
const assistModal=(n,k)=>{const r=consOf(S(n)).find(x=>x.k===k);
openModal(`<div class="dhead"><h2 style="margin:0">Consulta assistida · ${esc(r.fonte)}</h2>${MX}</div>
<p style="font-size:14px">Este órgão não tem integração automática na PoC. O sistema abre a consulta pública com o dado já preenchido; a fiscal confere e registra o resultado, que fica guardado com data, hora e quem consultou.</p>
<p class="note">Consultar: <b>${esc(r.q)}</b></p>
<button class="btn" id="abrir" type="button">Abrir consulta pública (simulado)</button>
<label for="aRes">Resultado</label><select id="aRes"><option value="">Escolher</option><option>Registro ativo</option><option>Registro inativo</option><option>Sem registro</option><option>Não localizado</option></select>
<label for="aObs">Observação</label><input id="aObs" placeholder="Ex.: registro nº 12345, válido até 2028">
<label for="aCap">Captura da tela (obrigatória)</label><input id="aCap" type="file" accept="image/*,.pdf">
<div class="mfoot"><button class="btn" data-a="mclose">Cancelar</button><button class="btn primary" id="aOk" disabled>Registrar consulta</button></div>`);
const res=$('#aRes'),cap=$('#aCap'),ok=$('#aOk'),chk=()=>{ok.disabled=!(res.value&&cap.files.length)};res.onchange=chk;cap.onchange=chk;
$('#abrir').onclick=()=>toast('Na versão real, abre a página pública do órgão com o dado já preenchido');
ok.onclick=async()=>{const reg={resp:res.value,obs:$('#aObs').value.trim(),file:cap.files[0].name,quando:now(),quem:USER};
 if(SRV){ok.disabled=true;try{reg.arq=await MC.servidor.capturar(cap.files[0])}catch(e){ok.disabled=false;toast('A captura não foi enviada: '+e.message);return}}
 state.assist[n+':'+k]=reg;log(USER,'Consulta assistida registrada · '+r.fonte+' · '+r.q+': '+res.value+' (captura '+cap.files[0].name+')');toast('Consulta registrada. Decida o alerta com essa evidência.');closeModal();redrawer()}};

/* consulta real de CNPJ (só com servidor) */
const cnpjModal=()=>{openModal(`<div class="dhead"><h2 style="margin:0">Consultar CNPJ</h2>${MX}</div><p class="mut" style="font-size:14px">Dados públicos da Receita Federal, via BrasilAPI. Os CNPJs da demonstração são fictícios e não aparecem aqui.</p>
<form id="cnF"><label for="cnI">CNPJ</label><input id="cnI" required maxlength="18" autocomplete="off" placeholder="00.000.000/0000-00"><div class="mfoot"><button class="btn primary" id="cnOk">Consultar</button></div></form><div id="cnR" aria-live="polite"></div>`);
$('#cnF').onsubmit=async e=>{e.preventDefault();const b=$('#cnOk'),R=$('#cnR');b.disabled=true;R.innerHTML='<p class="mut">Consultando…</p>';
 try{const d=await MC.servidor.cnpj($('#cnI').value);const c=d.cnpj.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/,'$1.$2.$3/$4-$5');
  R.innerHTML=`<table><tbody>${[['CNPJ',c],['Razão social',d.razao_social],['Nome fantasia',d.nome_fantasia],['Situação',d.situacao],['CNAE principal',[d.cnae,d.cnae_descricao].filter(Boolean).join(' · ')],['Sede',[d.municipio,d.uf].filter(Boolean).join(' / ')],['Abertura',(d.abertura||'').split('-').reverse().join('/')],['Fonte',d.fonte],['Consultado em',new Date(d.consultado_em).toLocaleString('pt-BR')]].map(x=>`<tr><td class="mut" style="width:130px">${x[0]}</td><td>${esc(x[1]||'—')}</td></tr>`).join('')}</tbody></table>`;
  log(USER,'Consulta de CNPJ na Receita: '+c+' · '+d.razao_social+' · '+d.situacao)}
 catch(err){R.innerHTML=`<p class="note">${esc(err.message)}</p>`}b.disabled=false}};

/* ---------- textos de saída ---------- */
const mailTxt=id=>{const c=COMP.find(x=>x.id===id),al=AL.filter(a=>a.status==='aceito'&&S(a.n).mont===id),k=new Set(al.map(a=>a.n)).size,g={};
al.forEach(a=>{const key=a.emp?'e'+a.rule:'s'+a.id;(g[key]=g[key]||[]).push(a)});
return `Para: contato@${c.nome.toLowerCase().normalize('NFD').replace(/[^a-z]/g,'')}.exemplo (fictício)
Assunto: CAU/SP · Fiscalização da Feira Fictícia 2027 · ${pl(k,'estande','estandes')}

Prezados, ${c.nome} (CNPJ ${c.cnpj}),

Na fiscalização da Feira Fictícia 2027 (São Paulo Expo, 18 a 21 de março de 2027), identificamos pontos que precisam de esclarecimento nos estandes em que a empresa atuou:

${Object.values(g).map(x=>x[0].emp?`• ${x[0].tit.replace(' (a confirmar)','')}, nos estandes ${x.map(a=>a.n).join(', ')}. ${x[0].ev.split('. ')[0]}.`:`• Estande ${x[0].n} (${S(x[0].n).exp}): ${x[0].tit}. ${x[0].ev}`).join('\n')}

Pedimos que envie, em até 10 dias, a documentação de responsabilidade técnica correspondente ou os esclarecimentos que julgar pertinentes.

Atenciosamente,
${c.fiscal}
Fiscalização · CAU/SP`};
const reportTxt=()=>{const acc=AL.filter(a=>a.status==='aceito'),c=cnt();
return `RELATÓRIO DE FISCALIZAÇÃO (RASCUNHO)
Campanha: Feira Fictícia 2027 · São Paulo Expo · 18 a 21 de março de 2027
Gerado em: ${now()} por ${USER}

Resumo: 40 estandes · ${c.pasta} com documentação · ${c.reg} regulares · ${c.cri} críticos · ${c.duv} dúvidas
Alertas aceitos: ${acc.length} · descartados: ${AL.filter(a=>a.status==='descartado').length} · em aberto: ${openA().length}

${acc.map(a=>{const s=S(a.n);return `Estande ${a.n} · ${s.exp} · montadora ${s.montNome}
  Infração indicada: ${a.tit} (regra ${a.rule})
  Evidência: ${a.ev}
  Decisão: aceito · justificativa: ${a.just}`}).join('\n\n')}

Os alertas são indicações para análise e não constituem, isoladamente, prova de infração.`};

/* ---------- roteamento ---------- */
const ALIAS={unidades:'estandes',fila:'estandes',entrada:'estandes'};
let cur='campanhas';
const render=()=>{try{$('#view').innerHTML=V[cur]();bindView()}catch(e){falha(e)}};
const route=()=>{let h=location.hash.slice(1);if(h==='entrada'){setTimeout(()=>openEntrada(),0)}h=ALIAS[h]||h;cur=h===''?'visao':(V[h]?h:'erro');if(cur==='pendencias'&&!state.tabSet)state.tab='pend';state.tabSet=false;closeAll();render();window.scrollTo(0,0)};
window.addEventListener('hashchange',route);
const rerender=()=>{const y=window.scrollY;render();window.scrollTo(0,y)};
const openEntrada=()=>{dr.dataset.n='';dr.dataset.c='';dr.dataset.v='entrada';openDrawer(entradaDrawer());bindEntrada()};

/* envio com servidor: confirmação, progresso e resumo no mesmo modal */
const LIXO=/(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini)$/i,MAX_ARQ=100e6;
const tam=b=>b>=1e6?(b/1e6).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(b/1e3))+' KB';
const envModal=(tit,corpo,pe)=>openModal(`<div class="dhead"><h2 style="margin:0">${tit}</h2></div>${corpo}<div class="mfoot">${pe}</div>`);
const barra=`<div class="prog" id="envB" role="progressbar" aria-label="Progresso do envio" aria-valuemin="0" aria-valuemax="100"><i></i></div><p class="mut" id="envT" aria-live="polite" style="font-size:14px"></p>`;
const travar=v=>{if(v)md.dataset.envio='1';else delete md.dataset.envio};
const pastaDe=itens=>{const p=new Set(itens.map(i=>i.caminho?i.caminho.split('/')[0]:''));return p.size===1?[...p][0]:''};
const confirmarEnvio=itens=>{const p=pastaDe(itens),t=itens.reduce((s,i)=>s+i.file.size,0),sub=new Set(itens.map(i=>(i.caminho||'').split('/').slice(0,-1).join('/'))).size;
 envModal(p?'Enviar a pasta “'+esc(p)+'”?':'Enviar estes arquivos?',`<div class="kv"><span><b>${itens.length}</b> ${itens.length===1?'arquivo':'arquivos'}</span><span><b>${sub}</b> ${sub===1?'pasta':'pastas'}</span><span><b>${tam(t)}</b> no total</span></div><ul class="envl">${itens.slice(0,6).map(i=>`<li><span>${esc(i.caminho||i.file.name)}</span><span class="mut">${tam(i.file.size)}</span></li>`).join('')}</ul>${itens.length>6?`<p class="mut" style="font-size:14px">e mais ${itens.length-6}</p>`:''}<p class="mut" style="font-size:14px">Os arquivos ficam no servidor, visíveis para todos os fiscais.</p>`,'<button class="btn" data-a="mclose">Cancelar</button><button class="btn primary" id="envOk">Enviar</button>');
 $('#envOk').onclick=()=>enviarSrv(itens);$('#envOk').focus()};
const enviarSrv=async itens=>{const grandes=itens.filter(i=>i.file.size>MAX_ARQ),bons=itens.filter(i=>i.file.size<=MAX_ARQ),erros=grandes.map(i=>i.file.name+': passa de 100 MB');
 const ctl=new AbortController(),p=pastaDe(itens),total=bons.reduce((s,i)=>s+i.file.size,0);let r={recebidos:0,duplicados:0,pendentes:0,erros:[],ids:[]},falhou='';
 envModal(p?'Enviando a pasta “'+esc(p)+'”':'Enviando '+pl(bons.length,'arquivo','arquivos'),barra,'<button class="btn" id="envC">Cancelar</button>');travar(true);$('#envC').onclick=()=>ctl.abort();
 const mostrar=(bytes,fase)=>{const b=$('#envB');if(!b)return;const pc=total?Math.min(100,Math.round(bytes/total*100)):0;b.classList.toggle('indef',fase==='org');b.firstElementChild.style.width=pc+'%';b.setAttribute('aria-valuenow',pc);$('#envT').textContent=fase==='org'?'Organizando: procurando duplicados e o estande de cada arquivo…':pc+'% · '+tam(bytes)+' de '+tam(total)};
 mostrar(0);
 try{if(bons.length)await MC.servidor.enviar(bons,{progresso:mostrar,sinal:ctl.signal,parcial:x=>{r.recebidos+=x.recebidos;r.duplicados+=x.duplicados;r.pendentes+=x.pendentes;r.ids.push(...x.ids);r.erros.push(...x.erros)}})}
 catch(e){falhou=e.name==='AbortError'?'Envio cancelado.':'O envio parou: '+e.message}
/* acompanha a leitura do conteúdo no servidor */
 const meus=()=>state.docs.filter(d=>r.ids.includes(d.id));let segue=true;
 if(r.ids.length&&!falhou){const b=$('#envB'),bt=$('#envC');if(bt){bt.textContent='Continuar em segundo plano';bt.onclick=()=>{segue=false}}
  if(b){b.classList.remove('indef');b.firstElementChild.style.width='0'}
  const fim=Date.now()+180000;while(segue&&Date.now()<fim){await MC.servidor.mudou();const lidos=meus().filter(d=>d.lei!=='lendo').length;
   if($('#envB')){$('#envB').firstElementChild.style.width=Math.round(lidos/r.ids.length*100)+'%';$('#envT').textContent='Lendo o conteúdo: '+lidos+' de '+r.ids.length}
   if(lidos>=r.ids.length)break;await new Promise(ok=>setTimeout(ok,600))}}
 travar(false);r.erros.unshift(...erros);
 const ds=meus(),lendo=ds.filter(d=>d.lei==='lendo').length,ns=new Set(ds.map(d=>d.n).filter(Boolean)),als=AL.filter(a=>a.real&&a.status==='aberto'&&ns.has(a.n)).sort((a,b)=>SEV[b.sev]-SEV[a.sev]||a.n-b.n);
 if(ds.length)r.pendentes=ds.filter(d=>!d.n&&!d.dup).length;
 const comEst=r.recebidos-r.duplicados-r.pendentes;
 envModal(falhou?'Envio não concluído':r.recebidos?'Envio concluído':'Nada foi enviado',`${falhou?`<p class="note">${esc(falhou)}${r.recebidos?' O que já tinha chegado continua salvo.':''}</p>`:''}${r.recebidos?`<div class="envr"><div><b>${r.recebidos}</b><span>${r.recebidos===1?'recebido':'recebidos'}</span></div><div><b class="t-reg">${comEst}</b><span>com estande</span></div><div><b>${r.duplicados}</b><span>${r.duplicados===1?'duplicado':'duplicados'}</span></div><div><b class="${r.pendentes?'t-duv':''}">${r.pendentes}</b><span>sem estande</span></div></div>`:''}${lendo?`<p class="mut" style="font-size:14px">A leitura de ${pl(lendo,'arquivo','arquivos')} continua no servidor. Os alertas aparecem sozinhos.</p>`:ns.size?`<h3 style="margin:4px 0 0">${als.length?pl(als.length,'alerta encontrado','alertas encontrados')+' em '+pl(new Set(als.map(a=>a.n)).size,'estande','estandes'):'Nenhum alerta em '+pl(ns.size,'estande lido','estandes lidos')}</h3>${als.length?`<ul class="envl">${als.slice(0,5).map(a=>`<li><button class="btn link" data-a="stand" data-n="${a.n}">Estande ${a.n} · ${esc(a.tit)}</button>${sev(a.sev)}</li>`).join('')}</ul>${als.length>5?`<p class="mut" style="font-size:14px">e mais ${als.length-5}</p>`:''}`:''}`:''}${r.erros.length?`<p class="t-cri" style="font-size:14px">${r.erros.map(esc).join('<br>')}</p>`:''}`,`${r.pendentes?'<button class="btn" id="envP">Resolver sem estande</button>':''}<button class="btn primary" data-a="mclose">Fechar</button>`);
 md.dataset.resumo='1';const b=$('#envP');if(b)b.onclick=()=>{closeAll();location.hash='pendencias'};redrawer();rerender()};
const soltarSrv=async dt=>{envModal('Lendo a pasta',barra,'');travar(true);$('#envB').classList.add('indef');
 let itens;try{itens=(await MC.servidor.soltos(dt,n=>{const t=$('#envT');if(t)t.textContent=pl(n,'arquivo encontrado','arquivos encontrados')})).filter(i=>!LIXO.test(i.caminho||i.file.name))}catch(e){travar(false);closeModal();toast('Não foi possível ler a pasta');return}
 travar(false);if(!itens.length){closeModal();toast('A pasta está vazia');return}
 if(itens.some(i=>i.caminho))confirmarEnvio(itens);else enviarSrv(itens)};
const addFiles=list=>{if(SRV){const it=[...list].map(file=>({file,caminho:file.webkitRelativePath||''})).filter(i=>!LIXO.test(i.file.name));if(it.length)enviarSrv(it);else toast('A pasta está vazia');return}[...list].forEach(fl=>{const nm=fl.name||fl,k=kindOf(nm),m=nm.match(/1[0-4]\d/),n=m&&S(+m[0])?+m[0]:null;
 const row={nm,sub:'Upload · '+(fl.size?Math.max(1,Math.round(fl.size/1024))+' KB':'arquivo'),k,st:'proc',dest:''};state.files.unshift(row);state.stats.rec++;state.stats.uni++;
 setTimeout(()=>{if(n){row.st='ok';row.dest='Estande '+n;state.stats.enc++}else{row.st='pend';row.dest='Sem estande';state.pend.push({nm,path:'Upload/'+nm,k,sug:null})}log(USER,'Recebido '+nm+(n?' · encaixado no estande '+n:' · sem estande'));redrawer();rerender()},700)});
 log(USER,pl(list.length,'arquivo enviado','arquivos enviados'));toast(pl(list.length,'arquivo recebido','arquivos recebidos'));redrawer()};
const bindEntrada=()=>{const fi=$('#fileIn'),d=$('#drop'),lf=$('#linkF');if(!fi)return;
 fi.onchange=()=>{if(fi.files.length)addFiles(fi.files);if(SRV)fi.value=''};d.ondragover=e=>{e.preventDefault();d.style.background='var(--soft)'};d.ondragleave=()=>{d.style.background=''};d.ondrop=e=>{e.preventDefault();if(SRV){d.style.background='';soltarSrv(e.dataTransfer);return}if(e.dataTransfer.files.length)addFiles(e.dataTransfer.files)};
 const pb=$('#pastaBtn'),pi=$('#pastaIn');if(pb){pb.onclick=()=>pi.click();pi.onchange=()=>{if(pi.files.length)addFiles(pi.files);pi.value=''}}
 lf.onsubmit=e=>{e.preventDefault();if(SRV){toast('A importação por link ainda não existe. Baixe a pasta e envie o ZIP.');return}const v=$('#linkIn').value.trim();if(!/^https?:\/\/|^[\w.-]+\.\w+\//.test(v)){toast('Cole um link válido de pasta compartilhada');return}const row={nm:v.replace(/^https?:\/\//,''),sub:'Link compartilhado · 12 arquivos',k:'link',st:'proc',dest:''};state.files.unshift(row);state.stats.rec+=12;state.stats.uni+=10;state.stats.dup+=2;redrawer();setTimeout(()=>{row.st='ok';row.dest='Processado';state.stats.enc+=10;log(USER,'Link importado: '+row.nm+' (12 arquivos, 2 duplicados)');redrawer()},900)}};
const bindView=()=>{
 const uq=$('#uq');if(uq){uq.oninput=()=>{state.uq=uq.value;const p=uq.selectionStart;rerender();const n=$('#uq');n.focus();n.setSelectionRange(p,p)};$('#uf').onchange=e=>{state.uf=e.target.value;rerender()}}
 const vs=$('#vst');if(vs){vs.onchange=()=>{state.vst=+vs.value;state.vres=null;rerender()};$('#offl').onchange=e=>{state.offline=e.target.checked;if(!state.offline)syncQ();else rerender()}}
 const mr=$('#mkRule');if(mr)mr.onchange=e=>{state.mkRule=e.target.checked;persist()}};

/* ---------- ações ---------- */
const sentPhoto=r=>{if(!S(r.n).pasta&&!state.pend.some(p=>p.nm==='IMG_vistoria_'+r.n+'.jpg'))state.pend.push({nm:'IMG_vistoria_'+r.n+'.jpg',path:'Vistoria/IMG_vistoria_'+r.n+'.jpg',k:'img',sug:r.n})};
const syncQ=()=>{const k=state.queue.length;if(k){state.queue.forEach(sentPhoto);log(USER,pl(k,'foto da fila sincronizada','fotos da fila sincronizadas'));toast(pl(k,'foto sincronizada','fotos sincronizadas'));state.queue=[];if(state.vres)state.vres.q=false}rerender()};

document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el)return;const a=el.dataset.a;
 if(a==='stand'){e.stopPropagation();closeModal();dr.dataset.n=el.dataset.n;dr.dataset.c='';dr.dataset.v='';openDrawer(standDrawer(+el.dataset.n))}
 else if(a==='field'){const y=dr.scrollTop;dr.innerHTML=standDrawer(+el.dataset.n,+el.dataset.f);dr.scrollTop=y}
 else if(a==='comp'){e.stopPropagation();dr.dataset.n='';dr.dataset.c=el.dataset.c;dr.dataset.v='';openDrawer(compDrawer(el.dataset.c));bindFz()}
 else if(a==='entrada')openEntrada();
 else if(a==='close')closeAll();
 else if(a==='mclose')closeModal();
 else if(a==='goCamp')location.hash='visao';
 else if(a==='goOut'){state.tab='out';state.tabSet=true;location.hash='pendencias'}
 else if(a==='logout'){if(SRV){MC.servidor.sair().then(()=>location.replace('/'),e=>toast('Não foi possível sair: '+e.message));return}MC.sair();location.replace('login.html')}
 else if(a==='resetDemo')resetModal();
 else if(a==='cnpj')cnpjModal();
 else if(a==='mode'){state.mode=el.dataset.m;rerender()}
 else if(a==='dec')decide(el.dataset.id,el.dataset.d);
 else if(a==='decAll')decide(AL.filter(x=>x.emp===el.dataset.c&&x.status==='aberto').map(x=>x.id),el.dataset.d);
 else if(a==='batchAll'){const ns=ST.filter(s=>s.tri==='reg'&&s.conf!=='ok'&&!s.notif);ns.forEach(s=>s.conf='ok');log(USER,ns.length+' estandes regulares confirmados em lote');toast(pl(ns.length,'estande confirmado','estandes confirmados'));rerender()}
 else if(a==='sort'){state.us*=-1;rerender()}
 else if(a==='csv'){const h='estande;expositor;montadora;autor;rrt_projeto;registro_autor;alertas;triagem;status';const t=[h,...ST.map(s=>[s.n,s.exp,s.montNome,s.autor,s.rrt,s.sit,ALn(s.n).filter(x=>x.status!=='descartado').length,{cri:'critico',duv:'duvida',reg:'regular'}[s.tri],stOf(s)].join(';'))].join('\n');
  openModal(`<div class="dhead"><h2 style="margin:0">Exportar planilha (CSV)</h2>${MX}</div><p class="mut" style="font-size:14px">Copie e cole numa planilha. Separador: ponto e vírgula.</p><pre>${esc(t)}</pre><div class="mfoot"><button class="btn" id="cpy">Copiar</button><button class="btn primary" id="dl">Baixar CSV</button></div>`);$('#cpy').onclick=()=>copy(t,'CSV copiado');$('#dl').onclick=()=>{baixar('estandes_feira_ficticia_2027.csv','\ufeff'+t,'text/csv');log(USER,'Planilha de estandes exportada (CSV)')}}
 else if(a==='tab'){state.tab=el.dataset.t;state.tabSet=true;rerender()}
 else if(a==='assoc'){const i=+el.dataset.i,sel=$('#ps'+i),p=state.pend[i];if(!sel.value){toast('Escolha um estande');sel.focus();return}
  state.pend.splice(i,1);state.stats.enc++;const fr=state.files.find(f=>(p.arq?f.id===p.arq:f.nm===p.nm)&&f.st==='pend');if(fr){fr.st='ok';fr.dest='Estande '+sel.value}
  if(SRV){const doc=state.docs.find(x=>x.id===p.arq);if(doc)doc.n=+sel.value;MC.servidor.recalcular()}
  if(state.mkRule){const r=p.path.split('/')[0]+'/ → estande '+sel.value;state.rules.push(r);log(USER,'Regra criada: '+r)}
  log(USER,p.nm+' associado ao estande '+sel.value);toast(p.nm+' → estande '+sel.value);rerender()}
 else if(a==='dups'){openModal(`<div class="dhead"><h2 style="margin:0">Duplicados removidos (${state.stats.dup})</h2>${MX}</div><p class="mut" style="font-size:14px">Fica uma cópia principal. As outras são registradas com o caminho de onde vieram e não entram na análise.</p>${state.docs.filter(d=>d.dup).map(d=>`<div style="border-top:1px solid var(--line);padding-top:10px"><b>${esc(d.nm)}</b><p class="mut" style="font-size:14px">Enviado · Arquivo idêntico</p><p style="font-size:14px">Mantida: ${esc(d.keep)}<br>Cópia: ${esc(d.path)}</p></div>`).join('')}${DUPS.map(d=>`<div style="border-top:1px solid var(--line);padding-top:10px"><b>${esc(d.nm)}</b><p class="mut" style="font-size:14px">${esc(d.tipo)} · ${d.also.length+1} cópias · ${esc(d.how)}</p><p style="font-size:14px">Mantida: ${esc(d.keep)}</p><details style="font-size:14px"><summary>Onde mais estava (${d.also.length})</summary><p class="mut" style="margin-top:4px">${d.also.map(esc).join('<br>')}</p></details></div>`).join('')}`)}
 else if(a==='ev'){const r=consOf(S(+el.dataset.n)).find(x=>x.k===el.dataset.k);openModal(`<div class="dhead"><h2 style="margin:0">Evidência da consulta</h2>${MX}</div><table><tbody>${[['Fonte',r.fonte+' ('+r.modo.toLowerCase()+')'],['Consulta',r.q],['Resposta',r.resp],['Quando',r.quando],['Quem',r.quem||'Sistema'],['Captura',r.cap]].map(x=>`<tr><td class="mut" style="width:110px">${x[0]}</td><td>${esc(x[1])}</td></tr>`).join('')}</tbody></table>${r.arq?`<p><a class="btn" href="${MC.servidor.arquivo(r.arq)}">Baixar captura</a></p>`:'<p class="note mut">Imagem da página consultada, guardada junto do registro (simulada neste protótipo).</p>'}`)}
 else if(a==='assist')assistModal(+el.dataset.n,el.dataset.k);
 else if(a==='mail'){const id=el.dataset.c,t=mailTxt(id);openModal(`<div class="dhead"><h2 style="margin:0">E-mail consolidado</h2>${MX}</div><pre>${esc(t)}</pre><p class="mut" style="font-size:14px">Rascunho para revisão. Quem envia é a fiscal, pelo e-mail da fiscalização.</p><div class="mfoot"><button class="btn" id="cpy">Copiar texto</button><button class="btn" id="dl">Baixar .txt</button><button class="btn primary" id="sent">Marcar como enviado</button></div>`);
  $('#cpy').onclick=()=>{copy(t,'E-mail copiado');log(USER,'E-mail consolidado copiado: '+COMP.find(x=>x.id===id).nome)};
  $('#dl').onclick=()=>baixar('email_'+id+'.txt',t,'text/plain');
  $('#sent').onclick=()=>{const c=COMP.find(x=>x.id===id),ns=[...new Set(AL.filter(x=>x.status==='aceito'&&S(x.n).mont===id).map(x=>x.n))];ns.forEach(n=>S(n).notif=true);log(USER,'Notificação enviada pela fiscal a '+c.nome+' ('+ns.length+' estandes: '+ns.join(', ')+')');toast('Registrado como enviado · '+pl(ns.length,'estande notificado','estandes notificados'));closeModal();redrawer();rerender()}}
 else if(a==='report'){const t=reportTxt();openModal(`<div class="dhead"><h2 style="margin:0">Rascunho do relatório</h2>${MX}</div><pre>${esc(t)}</pre><div class="mfoot"><button class="btn" id="cpy">Copiar</button><button class="btn primary" id="dl">Baixar .txt</button></div>`);$('#cpy').onclick=()=>copy(t,'Relatório copiado');$('#dl').onclick=()=>{baixar('relatorio_feira_ficticia_2027.txt',t,'text/plain');log(USER,'Rascunho do relatório baixado')}}
 else if(a==='snap'){const r={n:state.vst,t:now(),q:state.offline};state.vres=r;if(state.offline)state.queue.push(r);else sentPhoto(r);toast(r.q?'Foto na fila de envio':'Foto enviada');log(USER,'Foto da vistoria do estande '+r.n+(r.q?' (na fila de envio)':''));rerender()}
 else if(a==='send')syncQ();
 else if(a==='newCamp'){openModal(`<div class="dhead"><h2 style="margin:0">Nova campanha</h2>${MX}</div>
<form id="ncF" style="display:flex;flex-direction:column;gap:10px"><label for="ncT">Tipo</label><select id="ncT"><option>Evento</option><option>Condomínio</option></select><label for="ncN">Nome</label><input id="ncN" required placeholder="Ex.: Feira de Decoração 2027"><label for="ncO">Organizadora ou condomínio</label><input id="ncO" placeholder="Ex.: Organizadora Exemplo"><label for="ncL">Local</label><input id="ncL" placeholder="Ex.: Expo Center Norte"><label for="ncD">Período</label><input id="ncD" placeholder="Ex.: 10 a 13 de junho de 2027"><div class="mfoot"><button class="btn primary">Criar campanha</button></div></form>`);
  $('#ncF').onsubmit=ev=>{ev.preventDefault();const nm=$('#ncN').value.trim();if(!nm)return;state.camps.push({nome:nm,tipo:$('#ncT').value,org:$('#ncO').value.trim()||'—',local:$('#ncL').value.trim()||'—',datas:$('#ncD').value.trim()||'—',n:0,last:now()});log(USER,'Campanha criada: '+nm);toast('Campanha criada');closeModal();rerender()}}
});
if(SRV)MC.servidor.conectar({state,AL,ALF,ST,COMP,derivar,redesenhar:()=>{redrawer();if(cur)rerender()}}).then(route);else route();
}
