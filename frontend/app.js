// Frontend da BiblioTech — conversa com a API REST via fetch.
const API = '/api';
const ROTULO_STATUS = { 'quero-ler': 'Quero ler', lendo: 'Lendo', lido: 'Lido' };

const $ = (sel) => document.querySelector(sel);
const form = $('#form-livro');

// Escapa texto antes de inserir no HTML (evita XSS com dados do banco)
function esc(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

async function api(caminho, opcoes = {}) {
  const resp = await fetch(API + caminho, {
    headers: { 'Content-Type': 'application/json' },
    ...opcoes,
  });
  if (resp.status === 204) return null;
  const dados = await resp.json();
  if (!resp.ok) throw new Error(dados.erro || 'Erro na requisição');
  return dados;
}

// ---------- Estatísticas (GET /api/estatisticas) ----------
async function carregarEstatisticas() {
  const e = await api('/estatisticas');
  const porStatus = Object.fromEntries(e.porStatus.map((s) => [s._id, s.total]));

  $('#estatisticas').innerHTML = `
    <div class="stat"><div class="rotulo">Livros</div><div class="valor">${e.totalLivros}</div></div>
    <div class="stat"><div class="rotulo">Lidos / Lendo / Quero ler</div>
      <div class="valor">${porStatus.lido || 0} / ${porStatus.lendo || 0} / ${porStatus['quero-ler'] || 0}</div></div>
    <div class="stat"><div class="rotulo">Avaliações (média)</div>
      <div class="valor">${e.totalAvaliacoes} ${e.mediaGeral ? `(${e.mediaGeral}★)` : ''}</div></div>
    <div class="stat"><div class="rotulo">Mais bem avaliados</div>
      <ul>${e.melhores.map((m) => `<li>${esc(m.titulo)} — ${m.media}★</li>`).join('') || '<li>—</li>'}</ul></div>
    <div class="stat"><div class="rotulo">Gêneros</div>
      <ul>${e.porGenero.slice(0, 4).map((g) => `<li>${esc(g._id)} (${g.total})</li>`).join('') || '<li>—</li>'}</ul></div>
  `;

  // Preenche o filtro de gêneros com o que existe no banco
  const select = $('#filtro-genero');
  const atual = select.value;
  select.innerHTML = '<option value="">Todos os gêneros</option>' +
    e.porGenero.map((g) => `<option value="${esc(g._id)}">${esc(g._id)}</option>`).join('');
  select.value = atual;
}

// ---------- Lista de livros (GET /api/livros) ----------
async function carregarLivros() {
  const params = new URLSearchParams();
  if ($('#busca').value.trim()) params.set('q', $('#busca').value.trim());
  if ($('#filtro-status').value) params.set('status', $('#filtro-status').value);
  if ($('#filtro-genero').value) params.set('genero', $('#filtro-genero').value);

  const livros = await api('/livros?' + params);
  const container = $('#livros');

  if (livros.length === 0) {
    container.innerHTML = '<p class="vazio">Nenhum livro encontrado.</p>';
    return;
  }
  container.innerHTML = livros.map(renderLivro).join('');
}

function renderLivro(l) {
  const detalhes = Object.entries(l.detalhes || {})
    .map(([k, v]) => `<code>${esc(k)}</code>: ${esc(typeof v === 'object' ? JSON.stringify(v) : v)}`)
    .join(' · ');

  const avaliacoes = l.avaliacoes.map((a) => `
    <li>
      <span>${'★'.repeat(a.nota)}${'☆'.repeat(5 - a.nota)} ${esc(a.comentario)}</span>
      <button class="perigo pequeno" data-acao="remover-av" data-id="${l._id}" data-av="${a._id}">x</button>
    </li>`).join('');

  return `
  <article class="cartao livro">
    <div class="topo">
      <div>
        <h3>${esc(l.titulo)} ${l.ano ? `<small>(${l.ano})</small>` : ''}</h3>
        <div class="autor">${esc(l.autor)}</div>
      </div>
      <div class="botoes">
        <button class="secundario pequeno" data-acao="editar" data-id="${l._id}">Editar</button>
        <button class="perigo pequeno" data-acao="excluir" data-id="${l._id}">Excluir</button>
      </div>
    </div>
    <div class="tags">
      <span class="tag status">${ROTULO_STATUS[l.status]}</span>
      ${l.generos.map((g) => `<span class="tag">${esc(g)}</span>`).join('')}
      ${l.mediaNotas ? `<span class="tag">média ${l.mediaNotas}★</span>` : ''}
    </div>
    ${detalhes ? `<div class="detalhes">${detalhes}</div>` : ''}
    <div class="avaliacoes">
      <strong>Avaliações (${l.avaliacoes.length})</strong>
      <ul>${avaliacoes}</ul>
      <form class="form-avaliacao" data-id="${l._id}">
        <select name="nota">${[5, 4, 3, 2, 1].map((n) => `<option value="${n}">${n}★</option>`).join('')}</select>
        <input name="comentario" placeholder="Comentário" maxlength="500" />
        <button class="pequeno">Avaliar</button>
      </form>
    </div>
  </article>`;
}

async function atualizarTela() {
  try {
    await Promise.all([carregarLivros(), carregarEstatisticas()]);
  } catch (err) {
    $('#livros').innerHTML = `<p class="erro">${esc(err.message)}</p>`;
  }
}

// ---------- Criar / editar (POST / PUT) ----------
form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('#erro-form').textContent = '';
  const f = new FormData(form);

  let detalhes = {};
  const textoDetalhes = f.get('detalhes').trim();
  if (textoDetalhes) {
    try {
      detalhes = JSON.parse(textoDetalhes);
      if (typeof detalhes !== 'object' || Array.isArray(detalhes) || detalhes === null) throw new Error();
    } catch {
      $('#erro-form').textContent = 'Detalhes precisa ser um objeto JSON válido, ex.: {"paginas": 200}';
      return;
    }
  }

  const corpo = {
    titulo: f.get('titulo'),
    autor: f.get('autor'),
    ano: f.get('ano') ? Number(f.get('ano')) : undefined,
    generos: f.get('generos').split(',').map((g) => g.trim()).filter(Boolean),
    status: f.get('status'),
    detalhes,
  };

  const id = f.get('livroId');
  try {
    if (id) await api(`/livros/${id}`, { method: 'PUT', body: JSON.stringify(corpo) });
    else await api('/livros', { method: 'POST', body: JSON.stringify(corpo) });
    limparFormulario();
    atualizarTela();
  } catch (err) {
    $('#erro-form').textContent = err.message;
  }
});

function limparFormulario() {
  form.reset();
  form.elements.livroId.value = '';
  $('#titulo-form').textContent = 'Novo livro';
  $('#cancelar').hidden = true;
}
$('#cancelar').addEventListener('click', limparFormulario);

async function preencherEdicao(id) {
  const l = await api(`/livros/${id}`);
  form.elements.livroId.value = l._id;
  form.titulo.value = l.titulo;
  form.autor.value = l.autor;
  form.ano.value = l.ano ?? '';
  form.generos.value = l.generos.join(', ');
  form.status.value = l.status;
  form.detalhes.value = Object.keys(l.detalhes || {}).length ? JSON.stringify(l.detalhes, null, 2) : '';
  $('#titulo-form').textContent = 'Editando livro';
  $('#cancelar').hidden = false;
  form.scrollIntoView({ behavior: 'smooth' });
}

// ---------- Ações nos cartões (delegação de eventos) ----------
$('#livros').addEventListener('click', async (ev) => {
  const btn = ev.target.closest('button[data-acao]');
  if (!btn) return;
  const { acao, id, av } = btn.dataset;
  try {
    if (acao === 'editar') return preencherEdicao(id);
    if (acao === 'excluir') {
      if (!confirm('Excluir este livro?')) return;
      await api(`/livros/${id}`, { method: 'DELETE' });
    }
    if (acao === 'remover-av') await api(`/livros/${id}/avaliacoes/${av}`, { method: 'DELETE' });
    atualizarTela();
  } catch (err) {
    alert(err.message);
  }
});

$('#livros').addEventListener('submit', async (ev) => {
  if (!ev.target.matches('.form-avaliacao')) return;
  ev.preventDefault();
  const f = new FormData(ev.target);
  try {
    await api(`/livros/${ev.target.dataset.id}/avaliacoes`, {
      method: 'POST',
      body: JSON.stringify({ nota: Number(f.get('nota')), comentario: f.get('comentario') }),
    });
    atualizarTela();
  } catch (err) {
    alert(err.message);
  }
});

// ---------- Filtros ----------
let timer;
$('#busca').addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(carregarLivros, 300);
});
$('#filtro-status').addEventListener('change', carregarLivros);
$('#filtro-genero').addEventListener('change', carregarLivros);

// ---------- Status do banco ----------
api('/health')
  .then((h) => {
    const pill = $('#status-banco');
    pill.textContent = `MongoDB: ${h.banco}`;
    pill.className = 'pill ' + (h.banco === 'conectado' ? 'ok' : 'falha');
  })
  .catch(() => {
    $('#status-banco').textContent = 'API indisponível';
    $('#status-banco').className = 'pill falha';
  });

atualizarTela();
