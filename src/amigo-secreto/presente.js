import { gsap } from 'gsap';
import { confete, semMovimento } from '../shared/efeitos.js';
import { lacrar, lerEnvelope, abrir } from './cofre.js';

const $ = id => document.getElementById(id);
const EXEMPLO = {
  nome: 'Tia Ana',
  lista: '• Livro de receitas\n• Caneca térmica\n• Chinelo nº 37\n• Chocolate meio amargo'
};

export function iniciarPresente(mostrarTela) {
  let envelope = null, linha = null, pedido = 0;
  const carta = $('carta'), caixa = $('caixa'), palco = $('palco');
  const tampa = caixa.querySelector('.tampa'), corpo = caixa.querySelector('.corpo');

  function preparar() {
    linha?.kill();
    linha = null;
    gsap.set([carta, caixa, tampa, corpo], { clearProps: 'all' });
    palco.classList.remove('aberto');
    carta.inert = true;
    caixa.disabled = false;
    $('rever').hidden = true;
    $('dica').textContent = 'Toque no presente';
  }

  function terminar() {
    palco.classList.add('aberto');
    carta.inert = false;
    $('rever').hidden = false;
    $('dica').textContent = '';
    $('nomeTirado').focus({ preventScroll: true });
  }

  function abrirCaixa() {
    caixa.disabled = true;
    if (semMovimento) return terminar();
    linha = gsap.timeline({ onComplete: terminar })
      .to(caixa, { keyframes: { rotation: [0, -7, 7, -6, 6, -3, 0] }, duration: .7, ease: 'none' })
      .to(caixa, { scaleY: .88, scaleX: 1.08, duration: .18 })
      .to(caixa, { scaleY: 1, scaleX: 1, duration: .5, ease: 'elastic.out(1.2, .4)' })
      .to(tampa, { y: -260, x: -120, rotation: -55, opacity: 0, duration: .7, ease: 'power2.out' }, '<')
      .add(() => confete(), '<.1')
      .fromTo(carta, { opacity: 0, scale: .15, y: 160 }, { opacity: 1, scale: .4, y: -40, duration: .6, ease: 'back.out(1.6)' }, '<')
      .to(corpo, { y: 240, opacity: 0, duration: .55, ease: 'power2.in' }, '+=.1')
      .to(carta, { scale: 1, y: 0, rotationY: 360, duration: 1, ease: 'power3.inOut' }, '<');
  }

  function revelar(dados) {
    $('nomeTirado').textContent = dados.nome;
    $('listaTirada').textContent = dados.lista || 'Essa pessoa não fez lista. Capriche na surpresa!';
    preparar();
    mostrarTela('telaPresente');
  }

  caixa.addEventListener('click', abrirCaixa);
  $('rever').addEventListener('click', () => { preparar(); abrirCaixa(); });

  $('senha').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, ''); });
  $('formSenha').addEventListener('submit', async e => {
    e.preventDefault();
    const botao = $('botaoAbrir'), erro = $('erroSenha'), atual = envelope, vez = pedido;
    botao.disabled = true; botao.textContent = 'Abrindo…'; erro.textContent = '';
    try {
      const dados = await abrir(atual, $('senha').value);
      if (vez !== pedido) return; // o link mudou enquanto abria
      $('senha').blur();
      revelar(dados);
    } catch {
      if (vez !== pedido) return;
      erro.textContent = 'Senha incorreta. Confira os 4 números da mensagem.';
      if (!semMovimento) gsap.fromTo('#telaSenha', { x: -10 }, { x: 0, duration: .5, ease: 'elastic.out(2, .25)' });
      $('senha').select();
    } finally {
      botao.disabled = false; botao.textContent = 'Abrir';
    }
  });

  return {
    async abrirLink(hash) {
      const vez = ++pedido;
      try {
        if (hash === 'demo') {
          const token = await lacrar('Maria', EXEMPLO, '1234');
          if (vez !== pedido) return;
          envelope = lerEnvelope(token);
        } else {
          envelope = lerEnvelope(hash);
        }
      } catch {
        mostrarTela('telaRuim');
        return;
      }
      $('ola').textContent = hash === 'demo' ? 'Exemplo: a senha é 1234' : `Olá, ${envelope.para}!`;
      $('senha').value = '';
      $('erroSenha').textContent = '';
      mostrarTela('telaSenha');
      $('senha').focus({ preventScroll: true });
    }
  };
}
