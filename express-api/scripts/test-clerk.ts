// @ts-nocheck
import { clerkClient } from '@clerk/express';
import dotenv from 'dotenv';
dotenv.config();

async function testClerkConnection() {
  console.log('Testando conexión a la API de Clerk...');
  console.log(`Clerk Secret Key configurada: ${process.env.CLERK_SECRET_KEY ? 'Sí' : 'No'}`);
  
  if (!process.env.CLERK_SECRET_KEY) {
    console.error('❌ ERROR: CLERK_SECRET_KEY no está definido en el archivo .env');
    process.exit(1);
  }

  try {
    // Intentamos obtener la lista de usuarios. Esto requiere permisos válidos del Secret Key
    const response = await clerkClient.users.getUserList({ limit: 1 });
    console.log('✅ ¡Conexión exitosa a Clerk!');
    console.log(`Total de usuarios encontrados (muestra): ${response.data.length}`);
    if (response.data.length > 0) {
      console.log(`Primer usuario: ${response.data[0].emailAddresses[0]?.emailAddress}`);
    }
  } catch (error: any) {
    console.error('❌ ERROR al conectar con Clerk:');
    if (error.errors) {
      console.error(error.errors);
    } else {
      console.error(error.message || error);
    }
  }
}

testClerkConnection();
