import type { SoundKind } from '../types/game';

export type ToneFn = (
  ctx: AudioContext,
  type: OscillatorType,
  f0: number,
  f1: number,
  t0: number,
  dur: number,
  peak: number
) => void;

export type NoiseFn = (
  ctx: AudioContext,
  t0: number,
  dur: number,
  f0: number,
  f1: number,
  q: number,
  peak: number
) => void;

/**
 * Distinct tactile Web Audio foley synths for actions, room items, social/UI cues, and all 8 mini-games.
 * Returns `true` if `kind` was handled.
 */
export function playDistinctFoley(
  ctx: AudioContext,
  kind: SoundKind,
  now: number,
  tone: ToneFn,
  noiseBurst: NoiseFn
): boolean {
  switch (kind) {
    case 'paw_hop':
      tone(ctx, 'sine', 260, 460, now, 0.075, 0.11);
      noiseBurst(ctx, now, 0.04, 620, 320, 1.4, 0.06);
      tone(ctx, 'sine', 490, 390, now + 0.065, 0.065, 0.06);
      return true;
    case 'hug':
      // Warm cozy major-7th swell distinct from pet_purr and kiss.
      tone(ctx, 'sine', 330, 332, now, 0.34, 0.085);
      tone(ctx, 'sine', 415, 418, now + 0.03, 0.32, 0.068);
      tone(ctx, 'triangle', 494, 496, now + 0.06, 0.30, 0.055);
      tone(ctx, 'sine', 622, 626, now + 0.10, 0.28, 0.04);
      return true;
    case 'curtain_swish':
    case 'curtain_slide':
      noiseBurst(ctx, now, 0.36, 560, 1320, 1.35, 0.065);
      noiseBurst(ctx, now + 0.09, 0.24, 1180, 680, 1.6, 0.04);
      tone(ctx, 'sine', 740, 520, now + 0.03, 0.045, 0.024);
      return true;
    case 'equip_cloth':
      // Crisp soft fabric rustle + gentle button snap.
      noiseBurst(ctx, now, 0.11, 1450, 820, 1.6, 0.08);
      tone(ctx, 'triangle', 620, 420, now + 0.05, 0.045, 0.075);
      return true;
    case 'equip_decor':
      // Warm woody thump settling into the room.
      tone(ctx, 'sine', 165, 78, now, 0.12, 0.15);
      noiseBurst(ctx, now, 0.06, 520, 260, 1.8, 0.07);
      tone(ctx, 'triangle', 340, 280, now + 0.025, 0.06, 0.05);
      return true;
    case 'claim_reward':
      // Celebratory 4-note sparkle arpeggio distinct from shop spend coin chime.
      tone(ctx, 'triangle', 587, 587, now, 0.09, 0.11);
      tone(ctx, 'triangle', 784, 784, now + 0.075, 0.095, 0.115);
      tone(ctx, 'triangle', 988, 988, now + 0.15, 0.11, 0.12);
      tone(ctx, 'sine', 1175, 1175, now + 0.225, 0.26, 0.13);
      return true;
    case 'note_save':
      // Crisp paper flick + soft thumbtack pin tap.
      noiseBurst(ctx, now, 0.085, 2200, 1150, 1.4, 0.085);
      tone(ctx, 'triangle', 920, 380, now + 0.055, 0.042, 0.11);
      tone(ctx, 'sine', 660, 840, now + 0.09, 0.065, 0.055);
      return true;
    case 'card_flip':
      noiseBurst(ctx, now, 0.065, 1950, 920, 1.2, 0.085);
      tone(ctx, 'sine', 420, 620, now + 0.015, 0.045, 0.05);
      return true;
    case 'token_drop':
      // Smooth woody peg drop with tiny bounce clack.
      tone(ctx, 'triangle', 380, 155, now, 0.085, 0.14);
      noiseBurst(ctx, now + 0.02, 0.035, 1100, 640, 2.0, 0.06);
      tone(ctx, 'sine', 260, 180, now + 0.09, 0.045, 0.07);
      return true;
    case 'pipe_turn':
      // Tactile garden stone/ceramic click rotation.
      noiseBurst(ctx, now, 0.05, 1650, 780, 2.4, 0.085);
      tone(ctx, 'square', 310, 470, now, 0.04, 0.04);
      return true;
    case 'block_slide':
      // Warm smooth wooden block slide.
      noiseBurst(ctx, now, 0.11, 680, 420, 1.6, 0.085);
      tone(ctx, 'sine', 190, 125, now, 0.09, 0.09);
      return true;
    case 'bowl_shuffle':
      // Quick ceramic/wood brush whoosh across table mat.
      noiseBurst(ctx, now, 0.14, 980, 560, 1.4, 0.075);
      tone(ctx, 'sine', 240, 175, now + 0.02, 0.07, 0.045);
      return true;
    case 'merge_pop':
      // Juicy ascending harmonic merge pop.
      tone(ctx, 'sine', 390, 720, now, 0.09, 0.13);
      tone(ctx, 'triangle', 660, 1080, now + 0.045, 0.11, 0.095);
      return true;
    case 'squeak_pop':
      // Playful rubber dog-toy double squeak!
      tone(ctx, 'sine', 960, 1680, now, 0.065, 0.11);
      tone(ctx, 'sine', 1580, 1120, now + 0.062, 0.07, 0.095);
      return true;
    default:
      return false;
  }
}

