import { expect, it } from 'vitest';
import { createDemoNoticeRepository } from './demo-notice-repository';
import { buildExampleAgreements } from './example-agreements';
import { memoryStorage } from './memory-storage';

const [sample] = buildExampleAgreements(new Date());
if (!sample) throw new Error('Missing examples');
const answered = {
  ...sample,
  isExample: false,
  isInitiator: true,
  events: [{ type: 'accept', at: new Date().toISOString() }],
};

it('remembers what each account read', async () => {
  const storage = memoryStorage();
  let account = '5500000000';
  const notices = createDemoNoticeRepository(
    () => storage,
    () => account,
    { list: async () => [answered] },
  );
  const [first] = await notices.list();
  expect(first).toMatchObject({ kind: 'accepted', isRead: false });
  await notices.markRead([first?.id ?? '', first?.id ?? '']);
  expect((await notices.list()).map(({ isRead }) => isRead)).toEqual([true]);
  account = '5511111111';
  expect((await notices.list()).map(({ isRead }) => isRead)).toEqual([false]);
});
