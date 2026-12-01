import { carregarPreferenciaSom, salvarPreferenciaSom } from './armazenamento.js';

let contextoAudio = null;
let somAtivo = carregarPreferenciaSom();

function garantirContexto() {
  if (!somAtivo) return null;
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!contextoAudio) {
    contextoAudio = new AudioCtx();
  }
  if (contextoAudio.state === 'suspended') {
    contextoAudio.resume().catch(() => {});
  }
  return contextoAudio;
}

function tocarNota(frequencia, inicioSeg, duracaoSeg, tipo = 'sine', volume = 0.08) {
  const ctx = garantirContexto();
  if (!ctx) return;

  const agora = ctx.currentTime + inicioSeg;
  const osc = ctx.createOscillator();
  const ganho = ctx.createGain();

  osc.type = tipo;
  osc.frequency.setValueAtTime(frequencia, agora);

  ganho.gain.setValueAtTime(0.0001, agora);
  ganho.gain.exponentialRampToValueAtTime(volume, agora + 0.015);
  ganho.gain.exponentialRampToValueAtTime(0.0001, agora + duracaoSeg);

  osc.connect(ganho);
  ganho.connect(ctx.destination);

  osc.start(agora);
  osc.stop(agora + duracaoSeg + 0.02);
}

export function estaSomAtivo() {
  return somAtivo;
}

export function alternarSom() {
  somAtivo = !somAtivo;
  salvarPreferenciaSom(somAtivo);
  if (somAtivo) {
    tocarClique();
  }
  return somAtivo;
}

export function tocarClique() {
  tocarNota(660, 0, 0.06, 'triangle', 0.06);
}

export function tocarRolagemDado() {
  if (!somAtivo) return;
  const notas = [280, 340, 240, 410, 310, 480];
  notas.forEach((n, idx) => {
    tocarNota(n, idx * 0.065, 0.05, 'triangle', 0.05);
  });
}

export function tocarPasso(indicePasso = 0) {
  const escala = [523.25, 587.33, 659.25, 698.46, 783.99, 880];
  const freq = escala[indicePasso % escala.length];
  tocarNota(freq, 0, 0.11, 'sine', 0.07);
}

export function tocarPresente() {
  tocarNota(523.25, 0, 0.14, 'triangle', 0.08);
  tocarNota(659.25, 0.09, 0.16, 'triangle', 0.08);
  tocarNota(783.99, 0.18, 0.24, 'sine', 0.09);
  tocarNota(1046.5, 0.28, 0.35, 'sine', 0.07);
}

export function tocarCarta() {
  tocarNota(440, 0, 0.09, 'sine', 0.06);
  tocarNota(554.37, 0.08, 0.16, 'triangle', 0.07);
}

export function tocarAtencao() {
  tocarNota(392, 0, 0.15, 'triangle', 0.07);
  tocarNota(311.13, 0.14, 0.24, 'triangle', 0.07);
}

export function tocarVitoria() {
  const melodia = [
    [523.25, 0, 0.16],
    [659.25, 0.15, 0.16],
    [783.99, 0.3, 0.18],
    [1046.5, 0.48, 0.32],
    [783.99, 0.82, 0.16],
    [1046.5, 1.0, 0.5],
  ];
  melodia.forEach(([f, t, d]) => tocarNota(f, t, d, 'triangle', 0.09));
}
