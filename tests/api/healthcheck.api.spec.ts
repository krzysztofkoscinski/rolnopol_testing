import { expect, test } from '@playwright/test';

test.describe('Healthcheck', { tag: '@smoke' }, () => {
  test('HC-01: app under test is up and reports the pinned version', async ({ request }) => {
    const response = await request.get('healthcheck');

    expect(response.ok()).toBe(true);
    expect(await response.json()).toMatchObject({
      success: true,
      data: { status: 'healthy', version: '1.126.0' },
    });
  });
});
