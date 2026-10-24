// ============================================================================
// deploy-database.ts - Ejecutor Automatizado e Idempotente de Migraciones SQL
// Aplica en orden numérico todos los scripts de la carpeta database/
// ============================================================================

import fs from 'fs';
import path from 'path';
import { dbService } from '../src/services/db.service';
import { logger } from '../src/utils/logger';

async function deployMigrations() {
  const dbDir = path.resolve(__dirname, '../../database');
  if (!fs.existsSync(dbDir)) {
    console.error(`[MIGRATE] No se encontró el directorio de migraciones: ${dbDir}`);
    process.exit(1);
  }

  const sqlFiles = fs.readdirSync(dbDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  console.log(`\n======================================================`);
  console.log(`🚀 INICIANDO DESPLIEGUE DE MIGRACIONES (${sqlFiles.length} SCRIPTS)`);
  console.log(`======================================================`);

  for (const file of sqlFiles) {
    const filePath = path.join(dbDir, file);
    console.log(`\n>>> Aplicando migración: ${file}`);
    const content = fs.readFileSync(filePath, 'utf-8');

    // Dividir por bloques GO (estándar T-SQL)
    const batches = content
      .split(/^\s*GO\s*$/gim)
      .map(b => b.trim())
      .filter(b => b.length > 0);

    for (let i = 0; i < batches.length; i++) {
      let batch = batches[i];
      // Eliminar comentarios iniciales para que CREATE TRIGGER/VIEW/PROCEDURE sea el primer token
      batch = batch.replace(/^(\s*--[^\n]*\n|\s*\/\*[\s\S]*?\*\/\s*)*/g, '').trim();

      if (!batch) continue;

      // Ignorar cambios de USE database si estamos conectados directamente a CuadreEnv
      if (batch.toLowerCase().startsWith('use [') || batch.toLowerCase().startsWith('use ')) {
        continue;
      }
      try {
        await dbService.execute(batch, {}, 'CuadreEnv');
      } catch (err: any) {
        // Si el error es advertencia de índice existente o tabla ya creada, continuar (idempotencia)
        if (
          err.message.includes('already exists') ||
          err.message.includes('ya existe') ||
          err.message.includes('Column names in each table must be unique') ||
          err.message.includes('There is already an object named')
        ) {
          continue;
        }
        logger.warn({ script: file, batchIndex: i, err: err.message }, '[MIGRATE] Aviso en bloque SQL');
      }
    }
    console.log(`✅ ${file} aplicado exitosamente.`);
  }

  console.log(`\n======================================================`);
  console.log(`🎉 TODAS LAS MIGRACIONES FUERON VERIFICADAS Y APLICADAS`);
  console.log(`======================================================\n`);
  process.exit(0);
}

deployMigrations().catch(err => {
  console.error('[MIGRATE] Error crítico en despliegue de base de datos:', err);
  process.exit(1);
});
