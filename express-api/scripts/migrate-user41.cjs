const { dbService } = require('../dist/services/db.service');

const allModuleIds = [
  'dashboard', 'metrics', 'mobile-pos',
  'sales', 'billing', 'billing-reports-dgii', 'services', 'cash-register', 'fraud-guardian', 'receivables', 'credit-notes', 'customers',
  'inventory-stock', 'inventory-entries', 'inventory-outlets', 'inventory-transfers', 'inventory-warehouses', 'inventory-manage-requests', 'products', 'products-settings',
  'purchases-suppliers', 'purchases-orders', 'purchases-receipts', 'payments',
  'profile', 'users', 'admin-roles', 'admin-roles-matrix', 'admin-approvals', 'company-settings'
];

async function run() {
  const u = await dbService.queryOne('SELECT Id, Email, AllowedModulesJson FROM dbo.Users WHERE Id = 41');
  console.log('User 41 before:', u);
  if (u && (u.AllowedModulesJson === '["*"]' || u.AllowedModulesJson === '*')) {
    const jsonStr = JSON.stringify(allModuleIds);
    await dbService.execute(`UPDATE dbo.Users SET AllowedModulesJson = N'${jsonStr}' WHERE Id = 41`);
    console.log('User 41 updated to full explicit modules array!');
  } else {
    console.log('User 41 already has explicit modules or not found.');
  }
  process.exit(0);
}

run().catch(e => { console.error(e); process.exit(1); });
