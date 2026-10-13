// ============================================================================
// tenant-lifecycle.spec.ts - Test E2E de Ciclo Completo de Negocio
// Flujo: SuperAdmin Login -> Crear Tenant -> Asignar Proyecto -> Validar Satélite -> Simular Mora -> Bloqueo
// ============================================================================

import { test, expect, Page, APIRequestContext } from '@playwright/test';

test.describe('CuadreEnv USM - Ciclo de Vida del Tenant y Verificación Satélite', () => {
  const testCompany = {
    name: `Ferretería Cibao Test ${Date.now()}`,
    rnc: '131998822',
    email: `contacto_${Date.now()}@cibaotest.com`
  };

  test('Flujo Completo: Onboarding de Tenant, Licenciamiento y Bloqueo por Mora', async ({ page, request }: { page: Page; request: APIRequestContext }) => {
    // 1. Acceso a la Plataforma USM e Inicio de Sesión
    await page.goto('/');
    await page.fill('input[placeholder*="usuario" i], input[type="text"]', 'admin');
    await page.fill('input[type="password"]', 'admin123');
    await page.click('button[type="submit"]');

    // Comprobar que la barra superior y navegación están visibles
    await expect(page.locator('.topbar, .top-nav')).toBeVisible({ timeout: 8000 });

    // 2. Crear Tenant (Empresa) vía API Gateway
    const createCompanyRes = await request.post('/api/companies', {
      data: testCompany
    });
    expect(createCompanyRes.status()).toBe(200);
    const companyData = await createCompanyRes.json();
    const companyId = companyData.company?.id;
    expect(companyId).toBeDefined();

    // 3. Asignar el Software Satélite "CuadreEnv SaaS" (PRJ-CUADRE)
    const assignProjectRes = await request.post(`/api/companies/${companyId}/projects`, {
      data: { projectIds: ['PRJ-CUADRE'] }
    });
    expect(assignProjectRes.status()).toBe(200);

    // 4. Verificación Satélite Inicial: Debe tener acceso y emitir licenseToken firmado
    let licenseRes = await request.post('/api/license/verify', {
      data: {
        clientId: companyId,
        clientEmail: testCompany.email,
        projectCode: 'PRJ-CUADRE'
      }
    });
    expect(licenseRes.status()).toBe(200);
    let licenseJson = await licenseRes.json();
    expect(licenseJson.hasAccess).toBe(true);
    expect(licenseJson.licenseToken).toBeDefined();
    expect(licenseJson.paymentStatus).toBe('UP_TO_DATE');

    // 5. Simular Cobro Vencido con 6 días de mora (> 5 días de gracia reglamentarios)
    const recordPaymentRes = await request.post(`/api/users/${companyId}/payments`, {
      data: {
        amount: 49.00,
        status: 'PENDING',
        daysOverdue: 6,
        notes: 'Simulación de prueba E2E de morosidad'
      }
    });
    expect([200, 201]).toContain(recordPaymentRes.status());

    // 6. Verificación Satélite tras Morosidad: Debe activar modo RESTRICTED_CLOSING_ONLY
    licenseRes = await request.post('/api/license/verify', {
      data: {
        clientId: companyId,
        clientEmail: testCompany.email,
        projectCode: 'PRJ-CUADRE'
      }
    });
    expect(licenseRes.status()).toBe(200);
    licenseJson = await licenseRes.json();
    
    // Si la regla no destructiva está activa:
    if (licenseJson.mode === 'RESTRICTED_CLOSING_ONLY') {
      expect(licenseJson.allowNewSales).toBe(false);
      expect(licenseJson.allowCashClosing).toBe(true);
    } else {
      expect(licenseJson.hasAccess).toBe(false);
    }
  });
});
