'use strict';
/*
  Original chiptune songs. Each token is one step (an eighth note unless `div` says otherwise).
    lead / bass:  note name (C5, F#4, Bb3), '-' rest, '_' hold previous note
    drums:        k kick, s snare, h hi-hat, '-' nothing
    chords:       one chord per bar; "F/G" splits the bar in half. Played as a soft arpeggio.
*/
const SONGS = {
  title: {
    bpm: 112, loop: true,
    chords: 'C Am F G C Am Dm/G C',
    lead: `E5 _ G5 _ C6 _ B5 A5  G5 _ E5 _ C5 _ _ _  F5 _ A5 _ C6 _ D6 C6  B5 _ _ _ G5 _ _ _
           E5 _ G5 _ C6 _ E6 D6  C6 _ A5 _ E5 _ _ _  F5 _ A5 G5 F5 _ D5 _  C5 _ _ _ _ _ - -`,
    bass: `C3 _ _ _ G2 _ _ _  A2 _ _ _ E2 _ _ _  F2 _ _ _ C3 _ _ _  G2 _ _ _ D3 _ _ _
           C3 _ _ _ G2 _ _ _  A2 _ _ _ E2 _ _ _  D3 _ _ _ G2 _ _ _  C3 _ _ _ _ _ _ _`,
    drums: `k - h - s - h -  k - h - s - h h  k - h - s - h -  k - h - s - s -
            k - h - s - h -  k - h - s - h h  k - h - s - h -  k - - - s - - -`,
  },
  map: {
    bpm: 128, loop: true,
    chords: 'F C Dm Bb F C Bb/C F',
    lead: `A5 _ F5 _ C6 _ A5 _  G5 _ E5 _ C5 _ _ _  D5 F5 A5 _ D6 _ C6 _  Bb5 _ _ _ D5 _ _ _
           A5 _ F5 _ C6 _ A5 _  G5 E5 G5 _ C6 _ _ _  D6 _ C6 _ Bb5 _ G5 _  F5 _ _ _ - - - -`,
    bass: `F2 - C3 - F2 - C3 -  C3 - G2 - C3 - G2 -  D3 - A2 - D3 - A2 -  Bb2 - F2 - Bb2 - F2 -
           F2 - C3 - F2 - C3 -  C3 - G2 - C3 - G2 -  Bb2 - F2 - C3 - G2 -  F2 - C3 - F2 - - -`,
    drums: `k - h k s - h -  k - h k s - h -  k - h k s - h -  k - h k s - s s
            k - h k s - h -  k - h k s - h -  k - h k s - h -  k - h - s - - -`,
  },
  fields: {
    bpm: 150, loop: true,
    chords: 'C Am F G C Am F/G C',
    lead: `E5 G5 C6 _ B5 G5 E5 _  A5 _ G5 E5 C5 _ D5 E5  F5 _ A5 _ C6 _ A5 G5  G5 _ _ F5 E5 _ D5 _
           E5 G5 C6 _ D6 C6 B5 G5  A5 _ C6 _ E6 _ D6 C6  F5 A5 C6 A5 G5 B5 D6 B5  C6 _ _ _ G5 _ - -`,
    bass: `C3 - G3 - C3 - G3 -  A2 - E3 - A2 - E3 -  F2 - C3 - F2 - C3 -  G2 - D3 - G2 - B2 -
           C3 - G3 - C3 - G3 -  A2 - E3 - A2 - E3 -  F2 - C3 - G2 - D3 -  C3 - G2 - C3 - - -`,
    drums: `k h s h k h s h  k h s h k h s h  k h s h k h s h  k h s h k s s s
            k h s h k h s h  k h s h k h s h  k h s h k h s h  k h s h k - - -`,
  },
  caverns: {
    bpm: 132, loop: true,
    chords: 'Am Am F E Am Dm E Am',
    lead: `A4 - C5 - E5 - D5 C5  B4 - - - E4 - - -  F4 - A4 - C5 - B4 A4  G#4 - - - E4 - - -
           A4 - C5 - E5 - A5 G5  F5 - E5 - D5 - - -  E5 - D5 - C5 - B4 G#4  A4 - - - - - - -`,
    bass: `A2 A2 - A2 E2 - G2 -  A2 A2 - A2 E2 - G2 -  F2 F2 - F2 C3 - F2 -  E2 E2 - E2 B2 - G#2 -
           A2 A2 - A2 E2 - G2 -  D2 D2 - D2 A2 - F2 -  E2 E2 - E2 B2 - G#2 -  A2 - E2 - A2 - - -`,
    drums: `k - - h s - - h  k - k h s - - h  k - - h s - - h  k - k h s - s -
            k - - h s - - h  k - k h s - - h  k - - h s - - h  k - - - s - - -`,
  },
  skies: {
    bpm: 140, loop: true, div: 3, // waltz-y triplet feel: 6 steps per bar
    chords: 'G Em C D G Em C/D G',
    lead: `B5 _ D6 _ G6 _  F#6 _ E6 _ B5 _  C6 _ E6 _ G6 _  A6 _ _ _ F#6 _
           G6 _ D6 _ B5 _  E6 _ B5 _ G5 _  C6 E6 G6 _ F#6 A6  G6 _ _ _ _ _`,
    bass: `G2 _ D3 _ B2 _  E2 _ B2 _ G2 _  C3 _ G3 _ E3 _  D3 _ A3 _ F#3 _
           G2 _ D3 _ B2 _  E2 _ B2 _ G2 _  C3 _ G3 D3 A3 _  G2 _ D3 _ G2 _`,
    drums: `k - h - h -  k - h - h -  k - h - h -  k - h - s -
            k - h - h -  k - h - h -  k - h - s -  k - h - - -`,
  },
  summit: {
    bpm: 120, loop: true,
    chords: 'D Bm G A D Bm Em/A D',
    lead: `F#5 A5 D6 A5 F#6 _ E6 D6  D6 _ B5 _ F#5 _ _ _  G5 B5 D6 B5 G6 _ F#6 E6  E6 _ _ _ C#6 _ A5 _
           F#5 A5 D6 A5 F#6 _ A6 _  B6 _ F#6 _ D6 _ B5 _  E6 _ G6 _ A6 _ G6 E6  D6 _ _ _ - - - -`,
    bass: `D3 - A3 - D3 - A3 -  B2 - F#3 - B2 - F#3 -  G2 - D3 - G2 - D3 -  A2 - E3 - A2 - C#3 -
           D3 - A3 - D3 - A3 -  B2 - F#3 - B2 - F#3 -  E3 - B2 - A2 - E3 -  D3 - A2 - D3 - - -`,
    drums: `k - h - s - h -  k - h - s - h -  k - h - s - h -  k - h - s - h h
            k - h - s - h -  k - h - s - h -  k - h - s - h -  k - - - s - - -`,
  },
  canyon: {
    bpm: 146, loop: true,
    chords: 'Em Em C D Em Em C/B Em',
    lead: `E5 - E5 G5 - B5 - A5  G5 - E5 - D5 - E5 -  C5 - E5 G5 - C6 - B5  A5 - F#5 - D5 - - -
           E5 - E5 G5 - B5 - D6  E6 - D6 B5 - G5 - E5  C6 - B5 A5 - G5 F#5 -  E5 - - - B4 - E5 -`,
    bass: `E2 - B2 E2 - B2 E2 -  E2 - B2 E2 - B2 E2 -  C2 - G2 C2 - G2 C2 -  D2 - A2 D2 - A2 D2 -
           E2 - B2 E2 - B2 E2 -  E2 - B2 E2 - B2 E2 -  C2 - G2 - B1 - F#2 -  E2 - B2 E2 - - - -`,
    drums: `k - h k s - h -  k - h k s - h -  k - h k s - h -  k - h k s s s -
            k - h k s - h -  k - h k s - h -  k - h k s - h -  k - h - s - - -`,
  },
  factory: {
    bpm: 124, loop: true,
    chords: 'Cm Cm Ab G Cm Fm G G',
    lead: `C5 - - C5 Eb5 - D5 -  C5 - - G4 - - - -  Ab4 - - C5 Eb5 - F5 -  D5 - - B4 - G4 - -
           C5 - - C5 Eb5 - G5 -  F5 - Eb5 - D5 - C5 -  B4 - D5 - F5 - Ab5 -  G5 - - - - - - -`,
    bass: `C2 C2 C3 C2 C2 C3 C2 C3  C2 C2 C3 C2 C2 C3 C2 C3  Ab1 Ab1 Ab2 Ab1 Ab1 Ab2 Ab1 Ab2  G1 G1 G2 G1 G1 G2 G1 G2
           C2 C2 C3 C2 C2 C3 C2 C3  F1 F1 F2 F1 F1 F2 F1 F2  G1 G1 G2 G1 G1 G2 G1 G2  G1 G1 G2 G1 G1 G2 G1 G2`,
    drums: `k - h - s - h k  k - h - s - h -  k - h - s - h k  k - h - s - s s
            k - h - s - h k  k - h - s - h -  k - h - s - h k  k s s s s s s s`,
  },
  castle: {
    bpm: 118, loop: true,
    chords: 'Dm Dm Bb A Dm Gm A A',
    lead: `D5 - F5 - A5 - G5 F5  E5 - - - A4 - - -  Bb4 - D5 - F5 - E5 D5  C#5 - - - E5 - - -
           D5 - F5 - A5 - D6 C6  Bb5 - A5 - G5 - - -  A5 - G5 - F5 - E5 C#5  D5 - - - - - - -`,
    bass: `D2 - D2 - D2 - D2 -  D2 - D2 - C2 - C2 -  Bb1 - Bb1 - Bb1 - Bb1 -  A1 - A1 - A1 - A1 -
           D2 - D2 - D2 - D2 -  G1 - G1 - G1 - G1 -  A1 - A1 - A1 - C#2 -  D2 - A1 - D2 - - -`,
    drums: `k - - - s - - -  k - - - s - - h  k - - - s - - -  k - - - s - s -
            k - - - s - - -  k - - - s - - h  k - - - s - - -  k - s - s s s s`,
  },
  boss: {
    bpm: 168, loop: true,
    chords: 'Em C D B Em C D/B Em',
    lead: `E5 G5 B5 G5 E6 - D6 B5  C6 - G5 - E5 - G5 -  D6 - A5 - F#5 - A5 -  B5 - D#6 - F#6 - D#6 -
           E6 D6 B5 G5 E5 G5 B5 E6  C6 B5 G5 E5 C5 E5 G5 C6  D6 C6 A5 F#5 D#6 B5 F#5 D#5  E5 - - - E6 - - -`,
    bass: `E2 E3 E2 E3 E2 E3 E2 E3  C2 C3 C2 C3 C2 C3 C2 C3  D2 D3 D2 D3 D2 D3 D2 D3  B1 B2 B1 B2 B1 B2 B1 B2
           E2 E3 E2 E3 E2 E3 E2 E3  C2 C3 C2 C3 C2 C3 C2 C3  D2 D3 D2 D3 B1 B2 B1 B2  E2 E3 E2 E3 E2 - - -`,
    drums: `k h s h k k s h  k h s h k k s h  k h s h k k s h  k h s h k s s s
            k h s h k k s h  k h s h k k s h  k h s h k k s h  k s k s s s s s`,
  },
  water: {
    bpm: 96, loop: true,
    chords: 'F Dm Bb C F Dm Bb/C F',
    lead: `C5 _ F5 _ A5 _ _ G5  F5 _ D5 _ A4 _ _ _  Bb4 _ D5 _ F5 _ _ E5  E5 _ _ _ C5 _ _ _
           C5 _ F5 _ A5 _ C6 _  D6 _ C6 _ A5 _ F5 _  F5 _ D5 _ G5 _ E5 _  F5 _ _ _ _ _ _ _`,
    bass: `F2 _ _ _ C3 _ _ _  D2 _ _ _ A2 _ _ _  Bb1 _ _ _ F2 _ _ _  C2 _ _ _ G2 _ _ _
           F2 _ _ _ C3 _ _ _  D2 _ _ _ A2 _ _ _  Bb1 _ _ _ C2 _ _ _  F2 _ _ _ _ _ _ _`,
    drums: `k - - h - - h -  k - - h - - h -  k - - h - - h -  k - - h - - h -
            k - - h - - h -  k - - h - - h -  k - - h - - h -  k - - - - - - -`,
  },
  star: {
    bpm: 176, loop: true,
    chords: 'C F C G',
    lead: `C6 E6 G6 E6 C6 E6 G6 E6  F6 A6 C7 A6 F6 A6 C7 A6  C6 E6 G6 E6 C6 E6 G6 E6  D6 G6 B6 G6 D6 G6 B6 G6`,
    bass: `C3 C4 C3 C4 C3 C4 C3 C4  F2 F3 F2 F3 F2 F3 F2 F3  C3 C4 C3 C4 C3 C4 C3 C4  G2 G3 G2 G3 G2 G3 G2 G3`,
    drums: `k h s h k h s h  k h s h k h s h  k h s h k h s h  k h s h k s s s`,
  },
  ending: {
    bpm: 100, loop: true,
    chords: 'C G Am F C G F/G C',
    lead: `G5 _ E5 _ C5 _ E5 G5  B5 _ A5 _ G5 _ _ _  A5 _ C6 _ E6 _ D6 C6  A5 _ _ _ F5 _ _ _
           G5 _ E5 _ C6 _ B5 A5  B5 _ D6 _ G6 _ F6 E6  F6 _ E6 _ D6 _ B5 _  C6 _ _ _ _ _ _ _`,
    bass: `C3 _ G3 _ E3 _ G3 _  G2 _ D3 _ B2 _ D3 _  A2 _ E3 _ C3 _ E3 _  F2 _ C3 _ A2 _ C3 _
           C3 _ G3 _ E3 _ G3 _  G2 _ D3 _ B2 _ D3 _  F2 _ C3 _ G2 _ D3 _  C3 _ G2 _ C3 _ _ _`,
    drums: `k - h - s - h -  k - h - s - h -  k - h - s - h -  k - h - s - h -
            k - h - s - h -  k - h - s - h -  k - h - s - h -  k - - - - - - -`,
  },
  clear: {
    bpm: 160, loop: false,
    chords: 'C F G C',
    lead: `C5 E5 G5 C6 _ G5 C6 _  F5 A5 C6 F6 _ C6 F6 _  G5 B5 D6 G6 _ F6 E6 D6  C6 _ _ _ _ _ _ _`,
    bass: `C3 - - - C3 - - -  F2 - - - F2 - - -  G2 - - - G2 - - -  C3 _ _ _ _ _ _ _`,
    drums: `k - - - s - - -  k - - - s - - -  k - k - s s s s  k - - - - - - -`,
  },
  gameover: {
    bpm: 90, loop: false,
    chords: 'Am F E Am',
    lead: `E5 _ C5 _ A4 _ _ _  F4 _ A4 _ C5 _ _ _  B4 _ G#4 _ E4 _ _ _  A4 _ _ _ _ _ _ _`,
    bass: `A2 _ _ _ _ _ _ _  F2 _ _ _ _ _ _ _  E2 _ _ _ _ _ _ _  A1 _ _ _ _ _ _ _`,
    drums: `- - - - - - - -  - - - - - - - -  - - - - - - - -  - - - - - - - -`,
  },
};

if (typeof module !== 'undefined') module.exports = { SONGS };
