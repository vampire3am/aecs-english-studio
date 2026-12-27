export function waveBuffer(data: string, rate: number) {
  const audio = Buffer.from(data, 'base64');
  if (audio.length < 1000 || audio.length > 2800000) throw Error('Invalid recording');
  const h = Buffer.alloc(44);
  h.write('RIFF');
  h.writeUInt32LE(36 + audio.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(audio.length, 40);
  return Buffer.concat([h, audio]);
}
export function wav(data: string) {
  return 'data:audio/wav;base64,' + waveBuffer(data, 24000).toString('base64');
}
