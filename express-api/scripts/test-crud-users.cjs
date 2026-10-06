const { dotnetProxy } = require('../dist/services/dotnetProxy.service');

async function testCrud() {
  console.log('--- TEST CRUD USUARIOS ---');
  
  // 1. Obtener lista actual de usuarios
  const listRes = await dotnetProxy.getUsers({ page: 1, pageSize: 20 });
  console.log(`Total usuarios en el sistema: ${listRes.total}`);
  listRes.items.slice(0, 5).forEach(u => console.log(`- ID: ${u.id}, Nombre: ${u.fullName}, Email: ${u.email}, Activo: ${u.active}, Role: ${u.role}`));

  // 2. Crear un usuario de prueba para editar, desactivar y eliminar
  console.log('\n--- PASO 1: Creando usuario de prueba temporal ---');
  const created = await dotnetProxy.createUser({
    fullName: 'Test Operativo',
    email: 'test.operativo@cuadreenv.com',
    role: 'Employee',
    companyId: 1,
    temporaryPassword: 'TempPass123!'
  }, { id: 999, sub: '999', email: 'admin@cuadreenv.com' });
  console.log(`Usuario de prueba creado con ID: ${created.id}`);

  // 3. Probar EDITAR usuario
  console.log('\n--- PASO 2: Editando usuario (updateUser) ---');
  try {
    const editPayload = {
      fullName: 'Test Operativo Modificado',
      email: 'test.operativo@cuadreenv.com',
      role: 'Cajero POS',
      companyId: 1,
      phone: '809-555-1234'
    };
    const updated = await dotnetProxy.updateUser(created.id, editPayload, { id: 999, sub: '999', email: 'admin@cuadreenv.com' });
    console.log('Resultado updateUser:', updated ? `Éxito - Nombre: ${updated.fullName}, Role: ${updated.role}` : 'Falló (retornó null/undefined)');
  } catch (err) {
    console.error('ERROR en updateUser:', err.message);
  }

  // 4. Probar DESACTIVAR usuario
  console.log('\n--- PASO 3: Desactivando usuario (toggleStatus -> active = false) ---');
  try {
    const statusRes = await dotnetProxy.toggleStatus(created.id, false, { id: 999, sub: '999', email: 'admin@cuadreenv.com' });
    console.log('Resultado toggleStatus (desactivar):', statusRes);
  } catch (err) {
    console.error('ERROR en toggleStatus (desactivar):', err.message);
  }

  // 5. Probar REACTIVAR usuario
  console.log('\n--- PASO 4: Reactivando usuario (toggleStatus -> active = true) ---');
  try {
    const reactivateRes = await dotnetProxy.toggleStatus(created.id, true, { id: 999, sub: '999', email: 'admin@cuadreenv.com' });
    console.log('Resultado toggleStatus (activar):', reactivateRes);
  } catch (err) {
    console.error('ERROR en toggleStatus (activar):', err.message);
  }

  // 6. Probar ELIMINAR usuario
  console.log('\n--- PASO 5: Eliminando usuario (deleteUser) ---');
  try {
    const deleteRes = await dotnetProxy.deleteUser(created.id, { id: 999, sub: '999', email: 'admin@cuadreenv.com' });
    console.log('Resultado deleteUser:', deleteRes);
  } catch (err) {
    console.error('ERROR en deleteUser:', err.message);
  }

  // 7. Probar editar un usuario preexistente (por ejemplo ID 2 o 3)
  const targetExisting = listRes.items.find(u => u.id !== 1 && u.id !== created.id);
  if (targetExisting) {
    console.log(`\n--- PASO 6: Editando usuario preexistente ID: ${targetExisting.id} ---`);
    try {
      const editExisting = await dotnetProxy.updateUser(targetExisting.id, {
        fullName: targetExisting.fullName,
        email: targetExisting.email,
        role: targetExisting.role,
        companyId: targetExisting.companyId || 1
      }, { id: 999, sub: '999' });
      console.log('Resultado edit usuario preexistente:', editExisting ? `OK - ${editExisting.fullName}` : 'Falló (null)');
    } catch (err) {
      console.error('ERROR editando preexistente:', err.message);
    }

    console.log(`\n--- PASO 7: Desactivando usuario preexistente ID: ${targetExisting.id} ---`);
    try {
      const toggleExisting = await dotnetProxy.toggleStatus(targetExisting.id, false, { id: 999, sub: '999' });
      console.log('Resultado toggle usuario preexistente:', toggleExisting);
    } catch (err) {
      console.error('ERROR desactivando preexistente:', err.message);
    }
  }
}

testCrud().catch(err => {
  console.error('Error general:', err);
});
