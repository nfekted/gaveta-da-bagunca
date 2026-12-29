import { gsap } from 'gsap';
import { confete, semMovimento } from '../shared/efeitos.js';
import { sortear, inteiroAleatorio, ErroSorteio } from './sorteio.js';
import { lacrar } from './cofre.js';

const CHAVE = 'gaveta:amigo-secreto:1';
const $ = id => document.getElementById(id);

const novaPessoa = () => ({ id: crypto.randomUUID(), nome: '', lista: '', senha: '' });
const estadoInicial = () => ({ pessoas: [novaPessoa(), novaPessoa(), novaPessoa()], modo: 'circular', exclusoes: [], envios: null });
const senhaAleatoria = () => String(inteiroAleatorio(10000)).padStart(4, '0');
const chaveNome = s => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

function carregar() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    if (Array.isArray(salvo?.pessoas)) return salvo;
  } catch { /* navegador sem armazenamento ou dado corrompido */ }
  return estadoInicial();
}

function criar(tag, props = {}, ...filhos) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...filhos);
  return el;
}

export function iniciarCadastro(mostrarTela) {
  let estado = carregar();
  const salvar = () => {
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch { /* segue sem salvar */ }
  };
  const nomeDe = (p, i) => p.nome.trim() || `Pessoa ${i + 1}`;

  // ---------- participantes ----------
  function cartaoPessoa(p) {
    const campo = (rotulo, controle) => criar('label', { className: 'campo' }, criar('span', { textContent: rotulo }), controle);
    const nome = criar('input', { type: 'text', value: p.nome, maxLength: 40, className: 'nome' });
    const senha = criar('input', { type: 'text', value: p.senha, maxLength: 4, inputMode: 'numeric', className: 'senha', placeholder: '0000' });
    const lista = criar('textarea', { value: p.lista, rows: 3, maxLength: 800, placeholder: 'Ex.: caneca, chinelo nº 37, chocolate' });
    const sortearUma = criar('button', { type: 'button', className: 'texto', textContent: 'Sortear senha' });
    const remover = criar('button', { type: 'button', className: 'texto remover', textContent: 'Remover' });

    nome.addEventListener('input', () => { p.nome = nome.value; salvar(); desenharExclusoes(); });
    lista.addEventListener('input', () => { p.lista = lista.value; salvar(); });
    senha.addEventListener('input', () => { senha.value = p.senha = senha.value.replace(/\D/g, '').slice(0, 4); salvar(); });
    sortearUma.addEventListener('click', () => { senha.value = p.senha = senhaAleatoria(); salvar(); });

    const li = criar('li', { className: 'pessoa' },
      campo('Nome', nome), campo('Senha (4 números)', senha), campo('Lista de desejos', lista),
      criar('div', { className: 'rodape' }, sortearUma, remover));
    li.dataset.id = p.id;

    remover.addEventListener('click', () => {
      if ((p.nome || p.lista) && !confirm(`Remover ${p.nome || 'esta pessoa'}?`)) return;
      estado.pessoas = estado.pessoas.filter(x => x !== p);
      estado.exclusoes = estado.exclusoes.filter(par => !par.includes(p.id));
      salvar(); li.remove(); desenharExclusoes();
      $('maisUma').focus();
    });
    return li;
  }

  // ---------- exclusões ----------
  function desenharExclusoes() {
    for (const [i, select] of [$('excluirA'), $('excluirB')].entries()) {
      const antes = select.value;
      select.replaceChildren(...estado.pessoas.map((p, n) => new Option(nomeDe(p, n), p.id)));
      if (estado.pessoas.some(p => p.id === antes)) select.value = antes;
      else select.selectedIndex = Math.min(i, estado.pessoas.length - 1);
    }
    $('exclusoes').replaceChildren(...estado.exclusoes.map(par => {
      const [a, b] = par.map(id => {
        const i = estado.pessoas.findIndex(p => p.id === id);
        return nomeDe(estado.pessoas[i], i);
      });
      const tirar = criar('button', { type: 'button', textContent: '×', ariaLabel: `Liberar ${a} e ${b}` });
      tirar.addEventListener('click', () => {
        estado.exclusoes = estado.exclusoes.filter(x => x !== par);
        salvar(); desenharExclusoes();
      });
      return criar('li', {}, `${a} × ${b}`, tirar);
    }));
  }

  function desenharCadastro() {
    $('pessoas').replaceChildren(...estado.pessoas.map(cartaoPessoa));
    document.querySelector(`[name=modo][value="${estado.modo}"]`).checked = true;
    $('erro').textContent = '';
    desenharExclusoes();
  }

  // ---------- resultado ----------
  const mensagem = e =>
    `Oi, ${e.para}! 🎄🎁\nSeu amigo secreto já foi sorteado!\n\nAbra o link para descobrir quem você tirou:\n${e.link}\n\nSenha: ${e.senha}\n\nNão conte pra ninguém! 🤫`;

  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); return true; }
    catch { prompt('Copie a mensagem:', texto); return false; }
  }

  function linhaEnvio(envio) {
    const li = criar('li');
    const situacao = criar('span', { className: 'situacao' });
    const marcar = () => {
      envio.enviado = true; salvar();
      li.classList.add('enviado'); situacao.textContent = 'Enviado';
      contar();
    };
    if (envio.enviado) { li.classList.add('enviado'); situacao.textContent = 'Enviado'; }

    const botoes = criar('div', { className: 'botoes' });
    if (navigator.share) {
      const b = criar('button', { type: 'button', className: 'botao', textContent: 'Compartilhar' });
      b.addEventListener('click', async () => {
        try { await navigator.share({ text: mensagem(envio) }); marcar(); } catch { /* cancelado */ }
      });
      botoes.append(b);
    }
    const zap = criar('a', {
      className: 'botao zap', textContent: 'WhatsApp', target: '_blank', rel: 'noopener noreferrer',
      href: `https://api.whatsapp.com/send?text=${encodeURIComponent(mensagem(envio))}`
    });
    zap.addEventListener('click', marcar);
    const copia = criar('button', { type: 'button', className: 'botao claro', textContent: 'Copiar' });
    copia.addEventListener('click', async () => {
      if (!await copiar(mensagem(envio))) return;
      marcar(); copia.textContent = 'Copiado!';
      setTimeout(() => { copia.textContent = 'Copiar'; }, 1800);
    });
    botoes.append(zap, copia);

    li.append(criar('div', { className: 'quem' }, criar('b', { textContent: envio.para }), situacao), botoes);
    return li;
  }

  function contar() {
    const feitos = estado.envios.filter(e => e.enviado).length;
    $('progresso').textContent = `${feitos} de ${estado.envios.length} enviados`;
  }

  function desenharResultado() {
    $('envios').replaceChildren(...estado.envios.map(linhaEnvio));
    contar();
  }

  // ---------- sortear ----------
  function validar() {
    const vistos = new Set();
    for (const [i, p] of estado.pessoas.entries()) {
      const falha = (texto, seletor) => ({ texto, el: $('pessoas').children[i].querySelector(seletor) });
      if (!p.nome.trim()) return falha(`Falta o nome da pessoa ${i + 1}. Preencha ou remova.`, '.nome');
      if (vistos.has(chaveNome(p.nome))) return falha(`Há duas pessoas chamadas ${p.nome.trim()}. Diferencie os nomes.`, '.nome');
      vistos.add(chaveNome(p.nome));
      if (!/^\d{4}$/.test(p.senha)) return falha(`A senha de ${p.nome.trim()} precisa ter 4 números.`, '.senha');
    }
  }

  async function fazerSorteio() {
    const erro = $('erro');
    erro.textContent = '';
    const problema = validar();
    if (problema) { erro.textContent = problema.texto; problema.el.focus(); return; }

    const botao = $('botaoSortear');
    const campos = $('formulario').querySelectorAll('input, textarea, select, button');
    campos.forEach(c => { c.disabled = true; });
    botao.textContent = 'Misturando os papéis…';
    try {
      const { pessoas } = estado;
      const indice = new Map(pessoas.map((p, i) => [p.id, i]));
      const alvo = sortear(pessoas.length, estado.modo, estado.exclusoes.map(par => par.map(id => indice.get(id))));
      const base = location.href.split('#')[0];
      // O link leva a lista de quem foi tirado, cifrada com a senha dessa pessoa.
      estado.envios = await Promise.all(pessoas.map(async (p, i) => {
        const tirado = pessoas[alvo[i]];
        const token = await lacrar(p.nome.trim(), { nome: tirado.nome.trim(), lista: tirado.lista.trim() }, tirado.senha);
        return { para: p.nome.trim(), link: `${base}#${token}`, senha: tirado.senha, enviado: false };
      }));
      salvar();
      desenharResultado();
      mostrarTela('telaResultado');
      $('tituloResultado').focus({ preventScroll: true });
      confete();
    } catch (e) {
      erro.textContent = e instanceof ErroSorteio ? e.message
        : 'Não deu para gerar os links neste navegador. Abra o site em um navegador atualizado, por https.';
      if (!(e instanceof ErroSorteio)) console.error(e);
    } finally {
      campos.forEach(c => { c.disabled = false; });
      botao.textContent = 'Sortear';
    }
  }

  // ---------- eventos ----------
  $('formulario').addEventListener('submit', e => { e.preventDefault(); fazerSorteio(); });
  $('maisUma').addEventListener('click', () => {
    const p = novaPessoa();
    estado.pessoas.push(p); salvar();
    const li = cartaoPessoa(p);
    $('pessoas').append(li);
    desenharExclusoes();
    if (!semMovimento) gsap.from(li, { scale: .9, opacity: 0, duration: .4, ease: 'back.out(2)' });
    li.querySelector('.nome').focus();
  });
  $('sortearSenhas').addEventListener('click', () => {
    if (estado.pessoas.some(p => p.senha) && !confirm('Trocar também as senhas já preenchidas?')) {
      estado.pessoas.forEach(p => { p.senha ||= senhaAleatoria(); });
    } else {
      estado.pessoas.forEach(p => { p.senha = senhaAleatoria(); });
    }
    salvar();
    $('pessoas').querySelectorAll('.senha').forEach((el, i) => { el.value = estado.pessoas[i].senha; });
    if (!semMovimento) gsap.from('.pessoa .senha', { rotationX: -90, duration: .5, stagger: .05, clearProps: 'all' });
  });
  document.querySelectorAll('[name=modo]').forEach(r => r.addEventListener('change', () => { estado.modo = r.value; salvar(); }));
  $('excluir').addEventListener('click', () => {
    const a = $('excluirA').value, b = $('excluirB').value;
    if (!a || !b || a === b) { $('erro').textContent = 'Escolha duas pessoas diferentes para bloquear.'; return; }
    $('erro').textContent = '';
    if (!estado.exclusoes.some(par => par.includes(a) && par.includes(b))) estado.exclusoes.push([a, b]);
    salvar(); desenharExclusoes();
  });
  const apagar = () => {
    if (!confirm('Apagar participantes, listas e links deste navegador? Os links já enviados continuam abrindo.')) return;
    estado = estadoInicial();
    try { localStorage.removeItem(CHAVE); } catch { /* sem armazenamento */ }
    desenharCadastro(); mostrarTela('telaCadastro');
  };
  $('apagar').addEventListener('click', apagar);
  $('apagarResultado').addEventListener('click', apagar);
  $('voltar').addEventListener('click', () => {
    if (!confirm('Um novo sorteio muda os resultados. Os links já enviados continuam abrindo com o resultado antigo. Continuar?')) return;
    estado.envios = null; salvar();
    desenharCadastro(); mostrarTela('telaCadastro');
  });

  return {
    temResultado: () => Boolean(estado.envios),
    mostrar() {
      if (estado.envios) { desenharResultado(); mostrarTela('telaResultado'); }
      else { desenharCadastro(); mostrarTela('telaCadastro'); }
    }
  };
}
