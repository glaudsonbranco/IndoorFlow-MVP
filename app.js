const KEY='indoorflow_mvp_v1';
const state=JSON.parse(localStorage.getItem(KEY)||'null')||{
  clientes:[],
  telas:[],
  midias:[],
  campanhas:[]
};
let playerTimer=null, playerIndex=0;

function save(){localStorage.setItem(KEY,JSON.stringify(state));render();}
function id(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function esc(s=''){return String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));}
function today(){return new Date().toISOString().slice(0,10);}
function isActive(c){const t=today();return c.inicio<=t&&c.fim>=t;}

document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));
  document.querySelectorAll('.page').forEach(x=>x.classList.remove('active'));
  b.classList.add('active');document.getElementById(b.dataset.tab).classList.add('active');
});

formCliente.onsubmit=e=>{e.preventDefault();state.clientes.push({id:id(),nome:clienteNome.value,contato:clienteContato.value});e.target.reset();save();}
formTela.onsubmit=e=>{e.preventDefault();state.telas.push({id:id(),nome:telaNome.value,clienteId:telaCliente.value,local:telaLocal.value,online:true});e.target.reset();save();}
formMidia.onsubmit=e=>{e.preventDefault();state.midias.push({id:id(),nome:midiaNome.value,tipo:midiaTipo.value,url:midiaUrl.value,duracao:Number(midiaDuracao.value||10)});e.target.reset();midiaDuracao.value=10;save();}
formCampanha.onsubmit=e=>{e.preventDefault();const mids=[...campanhaMidia.selectedOptions].map(o=>o.value);state.campanhas.push({id:id(),nome:campanhaNome.value,telaId:campanhaTela.value,midias:mids,inicio:campanhaInicio.value,fim:campanhaFim.value});e.target.reset();save();}

function del(tipo,ident){state[tipo]=state[tipo].filter(x=>x.id!==ident);save();}
window.del=del;
window.toggleTela=(ident)=>{const t=state.telas.find(x=>x.id===ident);if(t){t.online=!t.online;save();}}

function render(){
  countClientes.textContent=state.clientes.length;
  countTelas.textContent=state.telas.length;
  countMidias.textContent=state.midias.length;
  countCampanhas.textContent=state.campanhas.length;

  telaCliente.innerHTML='<option value="">Selecione o cliente</option>'+state.clientes.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('');
  campanhaTela.innerHTML='<option value="">Selecione a tela</option>'+state.telas.map(t=>`<option value="${t.id}">${esc(t.nome)}</option>`).join('');
  playerTela.innerHTML='<option value="">Selecione a tela</option>'+state.telas.map(t=>`<option value="${t.id}">${esc(t.nome)}</option>`).join('');
  campanhaMidia.innerHTML=state.midias.map(m=>`<option value="${m.id}">${esc(m.nome)} (${m.tipo})</option>`).join('');

  listaClientes.innerHTML=state.clientes.length?state.clientes.map(c=>`<div class="item"><div><b>${esc(c.nome)}</b><small>${esc(c.contato||'Sem contato')}</small></div><button class="danger" onclick="del('clientes','${c.id}')">Excluir</button></div>`).join(''):'<p>Nenhum cliente cadastrado.</p>';

  listaTelas.innerHTML=state.telas.length?state.telas.map(t=>{const c=state.clientes.find(x=>x.id===t.clienteId);return `<div class="item"><div><b>${esc(t.nome)}</b><small>${esc(c?.nome||'Sem cliente')} • ${esc(t.local)}</small></div><div><span class="badge ${t.online?'online':'offline'}">${t.online?'Online':'Offline'}</span> <button onclick="toggleTela('${t.id}')">Alternar</button> <button class="danger" onclick="del('telas','${t.id}')">Excluir</button></div></div>`}).join(''):'<p>Nenhuma tela cadastrada.</p>';

  listaMidias.innerHTML=state.midias.length?state.midias.map(m=>`<div class="item"><div><b>${esc(m.nome)}</b><small>${esc(m.tipo)} • ${m.duracao}s</small></div><button class="danger" onclick="del('midias','${m.id}')">Excluir</button></div>`).join(''):'<p>Nenhuma mídia cadastrada.</p>';

  listaCampanhas.innerHTML=state.campanhas.length?state.campanhas.map(c=>{const t=state.telas.find(x=>x.id===c.telaId);return `<div class="item"><div><b>${esc(c.nome)}</b><small>${esc(t?.nome||'Sem tela')} • ${c.inicio} até ${c.fim} • ${c.midias.length} mídia(s)</small></div><div><span class="badge ${isActive(c)?'online':'offline'}">${isActive(c)?'Ativa':'Inativa'}</span> <button class="danger" onclick="del('campanhas','${c.id}')">Excluir</button></div></div>`}).join(''):'<p>Nenhuma campanha cadastrada.</p>';

  dashboardTelas.innerHTML=state.telas.length?state.telas.map(t=>`<div class="item"><div><b>${esc(t.nome)}</b><small>${esc(t.local)}</small></div><span class="badge ${t.online?'online':'offline'}">${t.online?'Online':'Offline'}</span></div>`).join(''):'<p>Cadastre uma tela para começar.</p>';
}
btnPlayer.onclick=()=>{playerModal.classList.remove('hidden');};
btnFecharPlayer.onclick=()=>{playerModal.classList.add('hidden');clearTimeout(playerTimer);playerStage.innerHTML='<div class="emptyPlayer">Selecione uma tela com campanha ativa.</div>';};
playerTela.onchange=()=>startPlayer(playerTela.value);

function startPlayer(telaId){
  clearTimeout(playerTimer);playerIndex=0;
  const c=state.campanhas.find(x=>x.telaId===telaId&&isActive(x));
  if(!c){playerStage.innerHTML='<div class="emptyPlayer">Nenhuma campanha ativa para esta tela.</div>';return;}
  const playlist=c.midias.map(mid=>state.midias.find(m=>m.id===mid)).filter(Boolean);
  if(!playlist.length){playerStage.innerHTML='<div class="emptyPlayer">Campanha sem mídias.</div>';return;}
  function play(){
    const m=playlist[playerIndex%playlist.length];
    playerStage.innerHTML=m.tipo==='video'
      ?`<video src="${esc(m.url)}" autoplay muted playsinline></video>`
      :`<img src="${esc(m.url)}" alt="${esc(m.nome)}">`;
    playerIndex++;
    playerTimer=setTimeout(play,Math.max(3,m.duracao)*1000);
  }
  play();
}
render();
