import { describe, expect, it } from 'vitest';
import { cleanName, downloadName, fileError, MAX_FILE_BYTES, referencesSchema, sniffType } from './documents';

const JPG = [0xff, 0xd8, 0xff, 0xe0];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PDF = [...'%PDF-1.7'].map((char) => char.charCodeAt(0));
const text = (value: string) => [...value].map((char) => char.charCodeAt(0));
const bytes = (values: number[]) => new Uint8Array(values);

describe('file validation', () => {
  it.each([
    ['ine.jpg', JPG],
    ['ine.JPEG', JPG],
    ['recibo.png', PNG],
    ['recibo.pdf', PDF],
  ])('accepts %s', (name, head) => {
    expect(fileError({ name, size: 1_000 }, bytes(head))).toBeNull();
  });

  it('accepts exactly 10 MB and rejects one byte more', () => {
    expect(fileError({ name: 'a.pdf', size: MAX_FILE_BYTES }, bytes(PDF))).toBeNull();
    expect(fileError({ name: 'a.pdf', size: MAX_FILE_BYTES + 1 }, bytes(PDF))).toMatch(/10 MB/);
    expect(fileError({ name: 'a.pdf', size: 0 }, bytes([]))).toMatch(/vacío/);
  });

  it.each([
    ['logo.svg', text('<svg xmlns=')],
    ['page.html', text('<!doctype html>')],
    // The name alone proves nothing.
    ['page.pdf', text('<!doctype html>')],
    ['logo.png', text('<svg xmlns=')],
    ['photo.jpg', PNG],
    ['virus.pdf.exe', PDF],
    ['sin-extension', PDF],
  ])('rejects %s', (name, head) => {
    expect(fileError({ name, size: 100 }, bytes(head))).toMatch(/JPG, PNG o PDF/);
  });

  it('knows the type by the signature', () => {
    expect([JPG, PNG, PDF, text('GIF89a')].map((head) => sniffType(bytes(head)))).toEqual([
      'image/jpeg',
      'image/png',
      'application/pdf',
      null,
    ]);
  });
});

describe('personal references', () => {
  const one = { name: 'Persona Uno', relation: 'Familiar', whatsapp: '55 0000 0001' };
  const two = { name: 'Persona Dos', relation: 'Trabajo', whatsapp: '+52 5500000002' };

  it('takes two contacts and keeps ten digits', () => {
    const parsed = referencesSchema.parse([one, two]);
    expect(parsed.map(({ whatsapp }) => whatsapp)).toEqual(['5500000001', '5500000002']);
  });

  it.each([
    ['one contact', [one]],
    ['three contacts', [one, two, { ...two, whatsapp: '5500000003' }]],
    ['the same phone twice', [one, { ...two, whatsapp: '5500000001' }]],
    ['a short phone', [one, { ...two, whatsapp: '550000' }]],
    ['no relation', [one, { ...two, relation: '' }]],
    ['a name without letters', [one, { ...two, name: '123' }]],
  ])('rejects %s', (_, value) => {
    expect(referencesSchema.safeParse(value).success).toBe(false);
  });
});

describe('file names', () => {
  it('downloads with the label and the extension of the content, never the received name', () => {
    expect(downloadName('Comprobante de domicilio', 'application/pdf')).toBe('Comprobante de domicilio.pdf');
    expect(downloadName('INE o pasaporte', 'image/jpeg')).toBe('INE o pasaporte.jpg');
  });

  it('shows names without control or direction characters', () => {
    expect(cleanName('recibo\u{202E}fdp\u{0}\u{200F}\u{2066}.png')).toBe('recibofdp.png');
  });
});
