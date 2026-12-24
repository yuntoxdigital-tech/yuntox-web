import { expect, test } from '@playwright/test';
import { signIn } from './support';

test('sends guests to sign in and back to the page they wanted', async ({ page }) => {
  await page.goto('/agreements?role=borrower');
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.getByRole('button', { name: 'Usar cuenta de prueba' }).click();
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL('/agreements?role=borrower');
});

test('never leaves the site after signing in', async ({ page }) => {
  for (const target of ['//example.com', '%2F%09%2Fexample.com']) {
    await page.context().clearCookies();
    await page.goto(`/login?next=${target}`);
    await page.getByRole('button', { name: 'Usar cuenta de prueba' }).click();
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page).toHaveURL('/home');
  }
});

test('covers the screen while signing in, removes it when that fails and confirms when it works', async ({
  page,
}) => {
  await page.goto('/login');
  const loader = page.getByRole('dialog', { name: 'Iniciando sesión…' });
  const submit = page.getByRole('button', { name: 'Iniciar sesión' });
  await page.getByRole('button', { name: 'Usar cuenta de prueba' }).click();
  await page.getByRole('textbox', { name: 'Contraseña' }).fill('Equivocada1!');
  await submit.click();
  await expect(loader).toBeVisible();
  expect(await loader.boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize() });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await expect(loader).toBeHidden();
  await page.getByRole('button', { name: 'Usar cuenta de prueba' }).click();
  await submit.click();
  await expect(loader).toBeVisible();
  await expect(page).toHaveURL('/home');
  await expect(page.getByText('Sesión iniciada correctamente.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('Sesión iniciada correctamente.')).toBeHidden();
});

test('rejects wrong credentials and signs out', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Número de celular').fill('5500000000');
  await page.getByLabel('Contraseña', { exact: true }).fill('incorrecta');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  // Next to the fields and in a toast.
  await expect(page.getByText('El número o la contraseña no coinciden.')).toHaveCount(2);

  await signIn(page);
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.getByRole('button', { name: 'Sí, cerrar sesión' }).click();
  await expect(page.getByText('Sesión cerrada correctamente.')).toBeVisible();
  await expect(page).toHaveURL('/');
  await page.goto('/home');
  await expect(page).toHaveURL(/\/login/);
});

test('creates an account and completes the profile', async ({ page }) => {
  await page.goto('/register');
  await page.getByRole('button', { name: 'Usar datos de prueba' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  const code = page.getByLabel('Código de verificación');
  await code.fill('000000');
  await page.getByRole('button', { name: 'Verificar' }).click();
  // Next to the fields and in a toast.
  await expect(page.getByText('El código no es correcto')).toHaveCount(2);
  await code.fill('842915');
  await page.getByRole('button', { name: 'Verificar' }).click();
  await expect(page.getByRole('link', { name: 'Completar mi perfil' })).toBeVisible();
  await page.goto('/agreements/any/formalize');
  await expect(page.getByText('Completa tu perfil para formalizar')).toBeVisible();
  await page.getByRole('main').getByRole('link', { name: 'Completar mi perfil' }).click();

  await page.getByRole('button', { name: 'Guardar perfil' }).click();
  await expect(page.getByText('Campo obligatorio.').first()).toBeVisible();
  await page.getByRole('button', { name: 'Usar datos de prueba' }).click();
  await page.getByRole('button', { name: 'Guardar perfil' }).click();
  await expect(page.getByText('Completo', { exact: true })).toBeVisible();
});

test('recovers the password', async ({ page }) => {
  await page.goto('/recover');
  await page.getByLabel('Número de celular').fill('5500000000');
  await page.getByRole('button', { name: 'Enviar código' }).click();
  await page.getByLabel('Código de verificación').fill('482610');
  await page.getByRole('button', { name: 'Verificar' }).click();
  await page.getByLabel('Contraseña nueva').fill('Nueva2026!');
  await page.getByLabel('Confirma la contraseña').fill('Nueva2026!');
  await page.getByRole('button', { name: 'Guardar contraseña' }).click();
  await expect(page).toHaveURL('/login');
});
