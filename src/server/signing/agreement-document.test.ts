import { expect, it } from 'vitest';
import { createAgreementDocument } from './agreement-document';
import { quote, request } from './service.fixtures';

it('states who lends and who owes', async () => {
  const { file } = await createAgreementDocument(request, quote, 'loanContract');
  const text = await file.text();
  expect(text).toContain('Prestatario: Ana');
  expect(text).toContain('Prestamista: Luis');
});

it('titles each PDF by its type, with the same notice of no validity', async () => {
  const [contract, note] = await Promise.all(
    request.documents.map(async (type) => (await createAgreementDocument(request, quote, type)).file.text()),
  );
  for (const text of [contract, note]) expect(text).toContain('PRUEBA SIN VALIDEZ');
  expect(contract).toContain('Contrato de mutuo con inter');
  expect(note).toContain('mercantil digital');
  expect(note).not.toContain('Contrato de mutuo');
});
