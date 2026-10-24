import jwt from 'jsonwebtoken';
import { rbacService, CANONICAL_PERMISSIONS, ALL_PERMISSION_TOKENS } from '../src/services/rbac.service';
import { dotnetProxy } from '../src/services/dotnetProxy.service';
import { normalizeSqlDateTime, getBusinessDateString, formatFriendlyLastLogin, formatBusinessDateTime } from '../src/utils/date.util';

async function runTests() {
  console.log('================================================================');
  console.log('TEST SUITE: POS, PWA, CASH REGISTER RBAC & COMPANY SETTINGS SYNC');
  console.log('================================================================\n');

  // 1. Verificar Permisos Canónicos
  console.log('1. Verificando Registro de Permisos Canónicos...');
  const expectedTokens = [
    'pos.access',
    'pos.pwa.access',
    'pos.services.bill',
    'services.create_quick',
    'cash_register.open',
    'cash_register.close',
    'cash_register.movements',
    'cash_register.supervisor_auth',
    'operations.void',
    'sales.void'
  ];

  for (const token of expectedTokens) {
    const found = CANONICAL_PERMISSIONS.find(p => p.token === token);
    if (!found) {
      throw new Error(`Permiso canónico faltante: ${token}`);
    }
  }
  console.log(`✓ Todos los ${expectedTokens.length} permisos granulares de POS, PWA y Caja están registrados en CANONICAL_PERMISSIONS.`);

  // 2. Verificar Roles Predeterminados (Cajero, Supervisor, Admin)
  console.log('\n2. Verificando Roles Predeterminados en rolesStore...');
  const roles = rbacService.getRoles();
  const cajeroRole = roles.find(r => r.name.toLowerCase() === 'cajero');
  const supervisorRole = roles.find(r => r.name.toLowerCase() === 'supervisor');
  const adminRole = roles.find(r => r.name.toLowerCase() === 'admin');

  if (!cajeroRole) throw new Error('Rol Cajero no encontrado en rolesStore');
  if (!supervisorRole) throw new Error('Rol Supervisor no encontrado en rolesStore');
  if (!adminRole) throw new Error('Rol Admin no encontrado en rolesStore');

  const cashierReqPerms = ['pos.access', 'pos.pwa.access', 'pos.services.bill', 'cash_register.open', 'cash_register.close', 'cash_register.movements'];
  for (const p of cashierReqPerms) {
    if (!cajeroRole.permissions.includes(p)) {
      throw new Error(`Rol Cajero carece del permiso: ${p}`);
    }
  }
  console.log('✓ Rol Cajero contiene todos los permisos requeridos (POS, PWA, Caja).');

  const supervisorReqPerms = [...cashierReqPerms, 'cash_register.supervisor_auth', 'operations.void', 'sales.void', 'services.create_quick'];
  for (const p of supervisorReqPerms) {
    if (!supervisorRole.permissions.includes(p)) {
      throw new Error(`Rol Supervisor carece del permiso: ${p}`);
    }
  }
  console.log('✓ Rol Supervisor contiene todos los permisos de Cajero + supervisor_auth + anulaciones.');

  // 3. Verificar Resolución de Acceso por Usuario
  console.log('\n3. Verificando resolveUserAccess para cajero y supervisor...');
  const cajeroAccess = rbacService.resolveUserAccess({
    role: 'Cajero',
    companyId: 6,
    modules: ['sales', 'cashregister', 'customers']
  });
  for (const p of cashierReqPerms) {
    if (!cajeroAccess.permissions.includes(p)) {
      throw new Error(`resolveUserAccess no incluyó ${p} para Cajero`);
    }
  }
  console.log('✓ resolveUserAccess asigna correctamente permisos a Cajero.');

  const supervisorAccess = rbacService.resolveUserAccess({
    role: 'Supervisor',
    companyId: 6,
    modules: ['sales', 'cashregister', 'inventory', 'audit']
  });
  for (const p of supervisorReqPerms) {
    if (!supervisorAccess.permissions.includes(p)) {
      throw new Error(`resolveUserAccess no incluyó ${p} para Supervisor`);
    }
  }
  console.log('✓ resolveUserAccess asigna correctamente permisos a Supervisor.');

  // 4. Verificar CompanySettings en Base de Datos / Mock
  console.log('\n4. Verificando Lectura y Escritura de CompanySettings...');
  const settings = dotnetProxy.getCompanySettings(6);
  console.log('Settings obtenidos para Company 6:', {
    companyId: settings.companyId,
    cashDiscrepancyTolerance: settings.cashDiscrepancyTolerance,
    enableFastServiceBilling: settings.enableFastServiceBilling,
    timeZone: settings.timeZone,
    currency: settings.currency
  });

  if (typeof settings.cashDiscrepancyTolerance !== 'number') {
    throw new Error('cashDiscrepancyTolerance no es numérico');
  }
  if (typeof settings.enableFastServiceBilling !== 'boolean') {
    throw new Error('enableFastServiceBilling no es booleano');
  }
  console.log('✓ CompanySettings recuperados correctamente con tipos validados.');

  // Probar actualización
  const updatedSettings = dotnetProxy.updateCompanySettings(6, {
    cashDiscrepancyTolerance: 65.0,
    enableFastServiceBilling: true,
    timeZone: 'America/Santo_Domingo'
  }, { id: 1, name: 'Admin Test' });

  if (updatedSettings.cashDiscrepancyTolerance !== 65.0) {
    throw new Error(`Fallo actualizando cashDiscrepancyTolerance (esperado: 65.0, obtenido: ${updatedSettings.cashDiscrepancyTolerance})`);
  }
  console.log('✓ updateCompanySettings actualizó cashDiscrepancyTolerance a 65.0');

  // Revertir a 50.0
  dotnetProxy.updateCompanySettings(6, {
    cashDiscrepancyTolerance: 50.0,
    enableFastServiceBilling: true,
    timeZone: 'America/Santo_Domingo'
  }, { id: 1, name: 'Admin Test' });
  console.log('✓ CompanySettings revertido a 50.0');

  // 5. Verificar Utilidades de Fecha y Hora
  console.log('\n5. Verificando Utilidades de Fechas y Horas (Timezone America/Santo_Domingo)...');
  const nowUtc = new Date().toISOString();
  const normalized = normalizeSqlDateTime('2026-10-18 03:30:00');
  console.log(`Fecha normalizada de SQL: 2026-10-18 03:30:00 -> ${normalized}`);
  if (!normalized || !normalized.endsWith('Z')) {
    throw new Error('normalizeSqlDateTime debe terminar en Z');
  }

  const businessDate = getBusinessDateString();
  console.log(`Fecha de negocio hoy (YYYY-MM-DD): ${businessDate}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(businessDate)) {
    throw new Error('getBusinessDateString debe tener formato YYYY-MM-DD');
  }

  const friendlyNow = formatFriendlyLastLogin(new Date().toISOString());
  console.log(`Fecha amigable de último login: ${friendlyNow}`);
  if (!friendlyNow.startsWith('Hoy,')) {
    throw new Error('formatFriendlyLastLogin de fecha actual debe decir "Hoy, ..."');
  }

  console.log('\n================================================================');
  console.log('✓ TODAS LAS PRUEBAS DE INTEGRACIÓN PASARON SATISFACTORIAMENTE');
  console.log('================================================================');
}

runTests().catch(err => {
  console.error('\n❌ ERROR EN TEST:', err);
  process.exit(1);
});
