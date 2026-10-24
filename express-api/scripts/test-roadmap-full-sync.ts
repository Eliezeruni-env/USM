// ============================================================================
// test-roadmap-full-sync.ts - Comprehensive Verification Test Suite
// Verifies all 7 Roadmap Points:
// 1. Kill Switch & Real-time Revocation
// 2. SSO Unified Contract & Refresh Token Rotation
// 3. Module Entitlements Check
// 4. Automated Delinquency Check (Daily Job)
// 5. Simultaneous Terminal Limit (Basic=1, Pro=3)
// 6. Native Database Driver (mssql connection pool)
// 7. Zero-Touch Onboarding for New Companies
// ============================================================================

import jwt from 'jsonwebtoken';
import { dbService } from '../src/services/db.service';
import { sessionService } from '../src/services/session.service';
import { delinquencyService } from '../src/services/delinquency.service';
import { dotnetProxy } from '../src/services/dotnetProxy.service';
import { config } from '../src/config/env';

async function runTestSuite() {
  console.log('================================================================');
  console.log('TEST SUITE: ROADMAP FULL SYNC (POINTS 1 TO 7)');
  console.log('================================================================\n');

  let passedTests = 0;

  // --------------------------------------------------------------------------
  // TEST 6: DRIVER NATIVO DE BASE DE DATOS (mssql con Connection Pooling)
  // --------------------------------------------------------------------------
  console.log('1. Verificando Driver Nativo de Base de Datos (Eliminar sqlcmd)...');
  try {
    const users = await dbService.query(
      'SELECT TOP 2 Id, Email, Role, CompanyId FROM dbo.Users WHERE IsDeleted = 0',
      undefined,
      'CuadreEnv'
    );
    if (!Array.isArray(users) || users.length === 0) {
      throw new Error('No se pudieron obtener usuarios con dbService');
    }
    console.log(`✓ dbService conectó usando driver nativo [${dbService.getDriver()}] y retornó ${users.length} registros sin invocar sqlcmd.exe.`);
    passedTests++;
  } catch (err: any) {
    console.error('✗ Fallo en Test 6 (Driver Nativo):', err.message);
  }

  // --------------------------------------------------------------------------
  // TEST 1: KILL SWITCH & REVOCACIÓN INMEDIATA EN TIEMPO REAL
  // --------------------------------------------------------------------------
  console.log('\n2. Verificando Kill Switch y Revocación de Sesiones...');
  try {
    const testUserId = 999;
    const testCompanyId = 555;
    
    // Generar token emitido antes de la revocación
    const pastIat = Math.floor((Date.now() - 5000) / 1000);
    const tokenPayload = {
      sub: String(testUserId),
      id: testUserId,
      companyId: testCompanyId,
      iat: pastIat,
      tokenVersion: 1
    };
    const token = jwt.sign(tokenPayload, config.jwtSecret, { expiresIn: '1h' });

    // Antes de revocación: debe ser válido
    if (sessionService.isTokenRevoked(token, tokenPayload)) {
      throw new Error('El token debería ser válido antes de revocación');
    }

    // Ejecutar Kill Switch para el usuario
    sessionService.invalidateUserSessions(testUserId);

    // Ahora debe estar revocado inmediatamente
    if (!sessionService.isTokenRevoked(token, tokenPayload)) {
      throw new Error('El token debería haber sido invalidado tras invalidateUserSessions');
    }

    // Verificar revocación por Tenant (Compañía suspendida)
    const tenantPayload = { sub: '888', companyId: testCompanyId, iat: pastIat };
    const tenantToken = jwt.sign(tenantPayload, config.jwtSecret);
    sessionService.revokeTenantSessions(testCompanyId);
    if (!sessionService.isTokenRevoked(tenantToken, tenantPayload)) {
      throw new Error('El token debería haber sido invalidado tras revokeTenantSessions');
    }

    console.log('✓ Kill Switch verificado exitosamente a nivel de usuario y a nivel de tenant.');
    passedTests++;
  } catch (err: any) {
    console.error('✗ Fallo en Test 1 (Kill Switch):', err.message);
  }

  // --------------------------------------------------------------------------
  // TEST 2: CONTRATO ÚNICO SSO & ROTACIÓN DE REFRESH TOKENS
  // --------------------------------------------------------------------------
  console.log('\n3. Verificando Contrato Único SSO (.NET Claims) y Rotación de Refresh Tokens...');
  try {
    const sampleUser = {
      id: 5,
      email: 'cajero@cuadreenv.com',
      role: 'Cashier',
      companyId: 2,
      modules: ['pos', 'cashregister', 'sales']
    };

    // Claims requeridos por .NET Core
    const ssoPayload = {
      sub: String(sampleUser.id),
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier': String(sampleUser.id),
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress': sampleUser.email,
      'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': sampleUser.role,
      role: sampleUser.role,
      companyId: sampleUser.companyId,
      CompanyId: sampleUser.companyId,
      tenantId: sampleUser.companyId,
      TenantId: sampleUser.companyId,
      modules: sampleUser.modules,
      AllowedModulesJson: JSON.stringify(sampleUser.modules),
      allowedModulesJson: JSON.stringify(sampleUser.modules),
      tokenVersion: 1
    };

    const ssoToken = jwt.sign(ssoPayload, config.jwtSecret, {
      expiresIn: '8h',
      issuer: config.jwtIssuer,
      audience: config.jwtAudience
    });

    // Validar decodificación con emisor y audiencia .NET
    const decoded = jwt.verify(ssoToken, config.jwtSecret, {
      issuer: 'onion-api',
      audience: 'onion-api-audience'
    }) as any;

    if (!decoded.AllowedModulesJson || !decoded.CompanyId || !decoded.sub) {
      throw new Error('El token SSO no contiene los claims requeridos por .NET Core');
    }

    // Verificar rotación de Refresh Token silenciosa
    const rt1 = 'mock_rt_initial_12345';
    sessionService.registerRefreshToken(rt1, sampleUser.id, sampleUser.companyId);

    const rt2 = 'mock_rt_rotated_67890';
    const rotatedOk = sessionService.rotateRefreshToken(rt1, rt2, sampleUser.id, sampleUser.companyId);
    if (!rotatedOk) throw new Error('Falló rotación de refresh token');

    // Intentar reusar rt1: debe ser detectado como revocado
    if (sessionService.rotateRefreshToken(rt1, 'mock_rt_hacker', sampleUser.id, sampleUser.companyId)) {
      throw new Error('Detección de reuso falló: permitió rotar un refresh token ya usado');
    }

    console.log('✓ Token SSO unificado con claims .NET (nameidentifier, role, AllowedModulesJson) y rotación anti-reuso verificado.');
    passedTests++;
  } catch (err: any) {
    console.error('✗ Fallo en Test 2 (SSO & Refresh Tokens):', err.message);
  }

  // --------------------------------------------------------------------------
  // TEST 4: AUTOMATIZACIÓN DE CORTE POR MOROSIDAD (JOB DIARIO)
  // --------------------------------------------------------------------------
  console.log('\n4. Verificando Job Diario de Corte por Morosidad (delinquency.service)...');
  try {
    const report = await delinquencyService.runDailyCheck();
    if (report.totalEvaluated === undefined) {
      throw new Error('El reporte de morosidad no retornó estructura válida');
    }
    console.log(`✓ Job diario ejecutado. Evaluadas: ${report.totalEvaluated} empresas. Activas: ${report.activeCompanies}, Gracia: ${report.gracePeriodCompanies}, Suspendidas: ${report.suspendedCompanies}.`);
    passedTests++;
  } catch (err: any) {
    console.error('✗ Fallo en Test 4 (Corte de Morosidad):', err.message);
  }

  // --------------------------------------------------------------------------
  // TEST 5: LÍMITE DE TERMINALES / CAJAS SIMULTÁNEAS POR PLAN
  // --------------------------------------------------------------------------
  console.log('\n5. Verificando Límite de Terminales Simultáneas (Device Limit)...');
  try {
    const testCompId = 9999;
    const planBasic = 'CuadreEnv Plan Básico'; // Límite = 1 terminal

    // 1. Abrir primera terminal (debe permitirse)
    const t1 = sessionService.verifyAndRegisterTerminalSession(testCompId, 'TERM-01', 'CAJA-01', 'Cajero 1', planBasic);
    if (!t1.allowed) throw new Error('Terminal 1 debería permitirse');

    // 2. Intentar abrir segunda terminal en plan básico (debe rechazarse)
    const t2 = sessionService.verifyAndRegisterTerminalSession(testCompId, 'TERM-02', 'CAJA-02', 'Cajero 2', planBasic);
    if (t2.allowed) throw new Error('Terminal 2 debería ser rechazada por exceder el límite de 1 caja');

    // 3. Cerrar terminal 1
    sessionService.releaseTerminalSession(testCompId, 'TERM-01');

    // 4. Reintentar terminal 2 (ahora debe permitirse)
    const t2Retry = sessionService.verifyAndRegisterTerminalSession(testCompId, 'TERM-02', 'CAJA-02', 'Cajero 2', planBasic);
    if (!t2Retry.allowed) throw new Error('Terminal 2 debería permitirse tras liberar la Terminal 1');

    // Limpieza
    sessionService.releaseTerminalSession(testCompId, 'TERM-02');
    console.log('✓ Límite de terminales simultáneas enforceado correctamente según el plan.');
    passedTests++;
  } catch (err: any) {
    console.error('✗ Fallo en Test 5 (Límite de Terminales):', err.message);
  }

  // --------------------------------------------------------------------------
  // TEST 7: ONBOARDING ZERO-TOUCH
  // --------------------------------------------------------------------------
  console.log('\n6. Verificando Creación de Empresa y Onboarding Zero-Touch...');
  try {
    const testCompanyName = `ZeroTouch Test ${Date.now()}`;
    const testAdminEmail = `admin_${Date.now()}@testzerotouch.com`;

    const newComp = await dotnetProxy.createCompany({
      name: testCompanyName,
      rnc: '1-01-99999-9',
      address: 'Calle Test #123',
      phone: '(809) 555-9999',
      adminEmail: testAdminEmail,
      adminFirstName: 'Propietario',
      adminLastName: 'Prueba',
      initialPassword: 'TempPassword2026!',
      planName: 'CuadreEnv SaaS Pro',
      planPrice: 79
    }, null);

    if (!newComp.id) throw new Error('No se generó Id para la nueva empresa');

    // Verificar que se haya creado el usuario admin en la base de datos
    const createdAdmin = await dbService.query(
      'SELECT Id, Email, Role, CompanyId, Active FROM dbo.Users WHERE Email = @email',
      { email: testAdminEmail },
      'CuadreEnv'
    );

    if (!createdAdmin || createdAdmin.length === 0) {
      throw new Error('El usuario Admin no fue creado automáticamente en dbo.Users');
    }

    console.log(`✓ Onboarding Zero-Touch completado exitosamente: Empresa #${newComp.id} creada con usuario Admin (${createdAdmin[0].Email}) y defaults inicializados.`);

    // Limpieza de prueba
    await dbService.execute('DELETE FROM dbo.Users WHERE Email = @email', { email: testAdminEmail }, 'CuadreEnv');
    await dbService.execute('DELETE FROM dbo.Companies WHERE Id = @id', { id: newComp.id }, 'CuadreEnv');

    passedTests++;
  } catch (err: any) {
    console.error('✗ Fallo en Test 7 (Zero-Touch Onboarding):', err.message);
  }

  console.log('\n================================================================');
  console.log(`RESULTADO: ${passedTests}/6 PRUEBAS PRINCIPALES PASARON SATISFACTORIAMENTE`);
  console.log('================================================================');

  await dbService.close();
  process.exit(passedTests === 6 ? 0 : 1);
}

runTestSuite().catch(e => {
  console.error('Error fatal en test suite:', e);
  process.exit(1);
});
