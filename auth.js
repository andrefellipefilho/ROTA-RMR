// Só ativa o login se o config.js tiver sido preenchido
const configurado = typeof SUPABASE_URL === 'string' && SUPABASE_URL.startsWith('https://');
const sb = (configurado && window.supabase) ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
const q = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
let usuario = null;

function traduz(m) {
  if (/invalid login/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/already registered/i.test(m)) return 'Este e-mail já tem conta. Use Entrar.';
  if (/at least 6|weak/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (/not confirmed/i.test(m)) return 'Confirme seu e-mail antes de entrar.';
  return m;
}
function mostrar(logado) {
  q('telaLogin').hidden = logado;
  q('telaApp').hidden = !logado;
  q('btnSair').hidden = !logado;
  q('quem').textContent = logado && usuario ? usuario.email : '';
}
async function entrar() {
  q('msgLogin').textContent = 'Entrando...';
  const { error } = await sb.auth.signInWithPassword({ email: q('email').value.trim(), password: q('senha').value });
  q('msgLogin').textContent = error ? traduz(error.message) : '';
}
async function criarConta() {
  q('msgLogin').textContent = 'Criando conta...';
  const { data, error } = await sb.auth.signUp({ email: q('email').value.trim(), password: q('senha').value });
  if (error) { q('msgLogin').textContent = traduz(error.message); return; }
  q('msgLogin').textContent = data.session ? '' : 'Conta criada! Confira seu e-mail para confirmar e depois clique em Entrar.';
}

// Banco de dados: ler as últimas 10 viagens do usuário logado
async function carregarHistorico() {
  const { data, error } = await sb.from('viagens').select('*').order('criado_em', { ascending: false }).limit(10);
  if (error) { q('hist').textContent = 'Não foi possível carregar o histórico.'; return; }
  q('hist').innerHTML = data.length
    ? '<table><tr><th>Quando</th><th>Perfil</th><th>Tempo</th><th>CO₂</th><th>Modais</th></tr>' + data.map(v =>
        `<tr><td>${new Date(v.criado_em).toLocaleString('pt-BR')}${v.chuva ? ' 🌧️' : ''}</td><td>${esc(v.perfil)}</td><td>${v.tempo_min} min</td><td>${v.co2_kg} kg</td><td>${(v.modais || []).map(m => MOD[m] ? MOD[m][0] : '').join(' ')}</td></tr>`).join('') + '</table>'
    : 'Nenhuma viagem salva ainda.';
}

// Banco de dados: salvar a rota atual (chamada pelo botão do app.js)
window.salvarViagem = async v => {
  if (!sb || !usuario) { q('aviso').textContent = 'Entre na sua conta para salvar.'; return; }
  const { error } = await sb.from('viagens').insert({ perfil: v.perfil, saida: v.saida, chuva: !!v.chuva, tempo_min: v.tempo, custo_rs: v.custo, co2_kg: v.co2, modais: v.modais });
  q('aviso').textContent = error ? 'Não foi possível salvar: ' + error.message : 'Viagem salva ✔';
  if (!error) carregarHistorico();
};

if (sb) {
  mostrar(false);
  q('btnEntrar').onclick = entrar;
  q('btnCriar').onclick = criarConta;
  q('btnSair').onclick = () => sb.auth.signOut();
  // Dispara ao abrir a página (sessão salva), ao entrar e ao sair
  sb.auth.onAuthStateChange((_evento, sessao) => {
    usuario = sessao ? sessao.user : null;
    mostrar(!!usuario);
    if (usuario) setTimeout(carregarHistorico, 0);
  });
}