import { expect, test } from '@playwright/test';

import {
  deleteAddress,
  getAdminSessionHeaders,
  TEST_DOMAIN,
  WORKER_URL,
} from '../../fixtures/test-helpers';

test.describe('Admin console', () => {
  test('preserves route state and confirms sensitive admin actions', async ({ page, request }) => {
    const adminHeaders = await getAdminSessionHeaders(request);
    const adminToken = adminHeaders['x-admin-auth'];
    await page.addInitScript((token) => {
      sessionStorage.setItem('adminAuth', token);
    }, adminToken);

    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const subject = `Admin console fixture ${suffix}`;
    const created = await request.post(`${WORKER_URL}/api/admin/new_address`, {
      headers: adminHeaders,
      data: { name: `admin-ui-${suffix}`, domain: TEST_DOMAIN },
    });
    expect(created.ok()).toBe(true);
    const address = await created.json();

    try {
      const seeded = await request.post(`${WORKER_URL}/api/admin/test/receive_mail`, {
        headers: adminHeaders,
        data: {
          from: `sender@${TEST_DOMAIN}`,
          to: address.address,
          raw: [
            `From: sender@${TEST_DOMAIN}`,
            `To: ${address.address}`,
            `Subject: ${subject}`,
            `Message-ID: <${suffix}@test>`,
            'Content-Type: text/html; charset=utf-8',
            '',
            '<p>Isolated admin console fixture</p>',
          ].join('\r\n'),
        },
      });
      expect(seeded.ok()).toBe(true);

      await page.goto('/zh/admin?view=flow');
      await expect(page.locator('.admin-next.ets-shell')).toBeVisible();
      const row = page.locator('.mail-row', { hasText: subject });
      await expect(row).toBeVisible();
      await row.click();
      await expect(page).toHaveURL(/view=flow/);
      await expect(page).toHaveURL(/mailId=mail-/);
      await expect(page).toHaveURL(/mode=detail/);

      const detailUrl = page.url();
      await page.reload();
      await expect(page.locator('.mail-row[aria-current="true"]', { hasText: subject })).toBeVisible();

      const search = page.locator('.searchbox input');
      await search.fill(subject);
      await expect(page).toHaveURL(/q=Admin(?:\+|%20)console/);
      await expect(page.locator('.mail-row', { hasText: subject })).toHaveCount(1);

      await page.goto('/zh/admin?view=identity');
      await page.goto(detailUrl);
      await page.goBack();
      await expect(page).toHaveURL(/view=identity/);
      await page.goForward();
      await expect(page).toHaveURL(/view=flow/);
      await expect(page.locator('.mail-row[aria-current="true"]', { hasText: subject })).toBeVisible();

      // One message: the button itself asks, the second press deletes.
      const deleteButton = page.locator('.mail-detail-panel .panel-head .detail-delete-btn');
      await deleteButton.click();
      await expect(deleteButton).toHaveText('确认删除');
      await expect(page.locator('.mail-row', { hasText: subject })).toHaveCount(1);
      await deleteButton.click();
      await expect(page.locator('.mail-row', { hasText: subject })).toHaveCount(0);

      await page.goto('/zh/admin?view=identity');
      const addressRow = page.locator('.panel-addresses tbody tr', { hasText: address.address });
      await expect(addressRow).toBeVisible();
      await addressRow.click();
      const addressDetails = page.getByRole('dialog', { name: '地址详情' });
      await expect(addressDetails).toBeVisible();
      await addressDetails.getByRole('button', { name: '登录凭证', exact: true }).click();
      const credentialResult = page.getByTestId('credential-result');
      await expect(credentialResult).toBeVisible();
      await expect(credentialResult).toContainText('/?jwt=');
      await page.keyboard.press('Escape');
      await expect(credentialResult).toBeHidden();
    } finally {
      if (!page.isClosed()) await deleteAddress(request, address.jwt);
    }
  });
});
