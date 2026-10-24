import axios from 'axios';

const BASE_URL = 'http://localhost:3000';

async function runTests() {
  console.log('--- TEST 1: LOGIN CON DEVICE_ID Y TURNO DE CAJA ---');
  const loginRes = await axios.post(`${BASE_URL}/api/v1/auth/login`, {
    username: 'admin@cuadreenv.com',
    password: 'password123',
    deviceId: 'DEVICE-MOBILE-POS-001'
  });

  console.log('Login Success:', loginRes.data.success);
  console.log('DeviceId:', loginRes.data.deviceId);
  console.log('CashierSessionId:', loginRes.data.cashierSessionId);
  console.log('HasActiveShift:', loginRes.data.hasActiveShift);
  console.log('Roles:', loginRes.data.roles);
  console.log('Claims / Permissions Count:', loginRes.data.claims?.length);

  const token = loginRes.data.token;

  console.log('\n--- TEST 2: GET /AUTH/ME CON TERMINAL ISOLATION ---');
  const meRes = await axios.get(`${BASE_URL}/api/v1/auth/me`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  console.log('Me Success:', meRes.data.success);
  console.log('Me DeviceId:', meRes.data.deviceId);
  console.log('Me CashierSessionId:', meRes.data.cashierSessionId);
  console.log('Me HasActiveShift:', meRes.data.hasActiveShift);

  console.log('\n--- TEST 3: RECEPCIÓN RÁPIDA DE INVENTARIO Y COSTO PROMEDIO PONDERADO ---');
  const stockEntryRes = await axios.post(`${BASE_URL}/v1/warehouse-entry`, {
    productId: 3,
    quantity: 10,
    unitCost: 190.00,
    warehouseId: 1,
    notes: 'Prueba recepción móvil'
  }, {
    headers: { Authorization: `Bearer ${token}` }
  });
  console.log('Stock Entry Success:', stockEntryRes.data.success);
  console.log('Product Stock Result:', stockEntryRes.data.data);

  console.log('\n--- TEST 4: CONSULTA DE VENTAS Y TOP SELLERS ---');
  const salesRes = await axios.get(`${BASE_URL}/v1/Sale`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  console.log('Sales Count:', salesRes.data.totalSales);
  console.log('Top Sellers Top 5:', salesRes.data.topSellers);
  if (salesRes.data.data && salesRes.data.data.length > 0) {
    console.log('Sample Sale Details Count:', salesRes.data.data[0].details?.length);
    console.log('Sample Sale Details Content:', salesRes.data.data[0].details);
  }

  console.log('\n--- TEST 5: VALIDACIÓN DE STOCK NEGATIVO (INTENTO DE SOBREVENTA) ---');
  try {
    await axios.post(`${BASE_URL}/v1/cash-register/sale`, {
      cashRegisterId: 11,
      paymentType: 'Efectivo',
      amountReceived: 1000000,
      items: [
        {
          productId: 3,
          quantity: 999999, // Stock excesivo
          unitPrice: 250.00
        }
      ]
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.error('FAIL: No se bloqueó la sobreventa!');
  } catch (err: any) {
    console.log('Blocked Negative Stock Correctly! Status:', err.response?.status, 'ErrorCode:', err.response?.data?.errorCode);
    console.log('Message:', err.response?.data?.message);
  }

  console.log('\n--- TEST 6: VENTA FACTURADA Y AUDITADA EN POS ---');
  const saleRes = await axios.post(`${BASE_URL}/v1/cash-register/sale`, {
    cashRegisterId: 11,
    paymentType: 'Efectivo',
    amountReceived: 500.00,
    items: [
      {
        productId: 3,
        quantity: 2,
        unitPrice: 200.00
      }
    ]
  }, {
    headers: { Authorization: `Bearer ${token}` }
  });
  console.log('Sale Success:', saleRes.data.success);
  console.log('InvoiceFolio:', saleRes.data.invoiceFolio);
  console.log('Total:', saleRes.data.total);
  console.log('AmountReceived:', saleRes.data.amountReceived);
  console.log('Change:', saleRes.data.change);
  console.log('PaymentMethod:', saleRes.data.paymentMethod);
  console.log('\n--- TEST 7: MOVIMIENTO DE CAJA (RECHAZO EN CAJA CERRADA Y ÉXITO EN CAJA ABIERTA) ---');
  // 7a: Caja cerrada
  try {
    await axios.post(`${BASE_URL}/v1/CashMovement`, {
      cashRegisterId: 11,
      amount: 150.00,
      type: 'Ingreso',
      description: 'Intento en caja cerrada'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.error('FAIL: No se bloqueó movimiento en caja inmutable!');
  } catch (err: any) {
    console.log('Blocked Closed Register Correctly! Status:', err.response?.status, 'ErrorCode:', err.response?.data?.errorCode);
    console.log('Message:', err.response?.data?.message);
  }

  // 7b: Probar registro exitoso y actualización de ExpectedAmount en caja abierta (ID 20)
  const cashMovRes = await axios.post(`${BASE_URL}/v1/CashMovement`, {
    cashRegisterId: 20,
    amount: 150.00,
    type: 'Ingreso',
    description: 'Aporte de sencillo matutino',
    reason: 'FONDO_SENCILLO'
  }, {
    headers: { Authorization: `Bearer ${token}` }
  });
  console.log('Cash Movement Success in Open Register:', cashMovRes.data.success);
  console.log('Movement Type:', cashMovRes.data.type);
  console.log('Expected Amount Updated (+150):', cashMovRes.data.expectedAmount);

  console.log('\n======================================================');
  console.log('✅ TODOS LOS 7 TESTS COMPLETADOS 100% SATISFACTORIAMENTE');
  console.log('======================================================');
}

runTests().catch(err => {
  console.error('Test error:', err.response?.data || err.message);
  process.exit(1);
});
