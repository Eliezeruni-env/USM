import { getDbPool } from './db.service';
import { logger } from '../utils/logger';
import { sessionService } from './session.service';
import { rbacService } from './rbac.service';

export interface PersistedSubscriptionPlan {
  id: string;
  name: string;
  projectId: string;
  projectName: string;
  badgeColor: string;
  price: number;
  currency: string;
  billingCycle: 'mensual' | 'anual' | 'trimestral';
  userLimit: number;
  features: string[];
  activeSubscribers: number;
  status: 'active' | 'archived';
}

export interface PersistedProjectModule {
  id: string;
  code: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  monthlyPriceAddon: number;
  minVersion: string;
  activeProjects: string[];
}

const DEFAULT_PLANS: PersistedSubscriptionPlan[] = [
  {
    id: 'SUB-CUADRE-BASIC',
    name: 'Cuadre Básico',
    projectId: 'PRJ-CUADRE',
    projectName: 'CuadreEnv SaaS',
    badgeColor: '#4B3FDE',
    price: 29,
    currency: 'USD',
    billingCycle: 'mensual',
    userLimit: 3,
    features: ['1 Caja física', 'Arqueo ciego estándar', 'Cierres Z diarios', 'Exportación PDF'],
    activeSubscribers: 0,
    status: 'active'
  },
  {
    id: 'SUB-CUADRE-PRO',
    name: 'Cuadre Profesional Multi-Caja',
    projectId: 'PRJ-CUADRE',
    projectName: 'CuadreEnv SaaS',
    badgeColor: '#4B3FDE',
    price: 49,
    currency: 'USD',
    billingCycle: 'mensual',
    userLimit: 10,
    features: ['Hasta 5 Cajas', 'Auditoría anti-fraude', 'Alertas WhatsApp/Email', 'Multi-usuario en vivo'],
    activeSubscribers: 0,
    status: 'active'
  },
  {
    id: 'SUB-ENTERPRISE-SUITE',
    name: 'Suite Global Enterprise',
    projectId: 'ALL',
    projectName: 'Todos los Proyectos',
    badgeColor: '#8B5CF6',
    price: 199,
    currency: 'USD',
    billingCycle: 'mensual',
    userLimit: 50,
    features: ['Cajas ilimitadas', 'Multi-sucursal', 'Reportes DGII', 'Soporte dedicado'],
    activeSubscribers: 0,
    status: 'active'
  }
];

const DEFAULT_MODULES: PersistedProjectModule[] = [
  {
    id: 'MOD-POS',
    code: 'sales',
    name: 'Punto de Venta (POS)',
    description: 'Facturación rápida, descuentos, devoluciones y notas de crédito.',
    category: 'Caja & Arqueo',
    icon: 'shopping-cart',
    monthlyPriceAddon: 0,
    minVersion: '1.0',
    activeProjects: ['PRJ-CUADRE']
  },
  {
    id: 'MOD-CASH',
    code: 'cashregister',
    name: 'Arqueo y Turnos de Caja',
    description: 'Apertura, cierre ciego, movimientos de efectivo y supervisión.',
    category: 'Caja & Arqueo',
    icon: 'wallet',
    monthlyPriceAddon: 0,
    minVersion: '1.0',
    activeProjects: ['PRJ-CUADRE']
  },
  {
    id: 'MOD-INV',
    code: 'inventory',
    name: 'Inventario, Lotes FEFO e Inteligencia',
    description: 'Control multi-almacén, vencimientos FEFO y sugerencias de reposición.',
    category: 'Operaciones & Stock',
    icon: 'package',
    monthlyPriceAddon: 15,
    minVersion: '1.0',
    activeProjects: ['PRJ-CUADRE']
  },
  {
    id: 'MOD-DGII',
    code: 'reports',
    name: 'Reportes Fiscales DGII (606/607)',
    description: 'Generación de formatos DGII, secuencias NCF y reportes gerenciales.',
    category: 'Fiscal & Facturación',
    icon: 'file-text',
    monthlyPriceAddon: 20,
    minVersion: '1.0',
    activeProjects: ['PRJ-CUADRE']
  }
];

let initialized = false;

export const usmPersistenceService = {
  async ensureTables(): Promise<void> {
    if (initialized) return;
    const pool = await getDbPool();
    await pool.query(`
      CREATE TABLE IF NOT EXISTS usm_revoked_tokens (
        token_hash TEXT PRIMARY KEY,
        revoked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        expires_at TIMESTAMPTZ NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_usm_revoked_tokens_expires ON usm_revoked_tokens (expires_at);

      CREATE TABLE IF NOT EXISTS usm_revocation_stamps (
        scope_key TEXT PRIMARY KEY,
        scope_type TEXT NOT NULL,
        revoked_at_ms BIGINT NOT NULL DEFAULT 0,
        security_stamp INT NOT NULL DEFAULT 1,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS usm_refresh_tokens (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        company_id INT NULL,
        family_id TEXT NOT NULL,
        expires_at_ms BIGINT NOT NULL,
        compromised BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_usm_refresh_tokens_family ON usm_refresh_tokens (family_id);

      CREATE TABLE IF NOT EXISTS usm_roles (
        id SERIAL PRIMARY KEY,
        company_id INT NOT NULL DEFAULT 0,
        company_name TEXT NULL,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        color TEXT NOT NULL DEFAULT '#4B3FDE',
        is_system_role BOOLEAN NOT NULL DEFAULT FALSE,
        modules_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        permissions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (company_id, name)
      );

      CREATE TABLE IF NOT EXISTS usm_subscription_plans (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        project_id TEXT NOT NULL,
        project_name TEXT NOT NULL,
        badge_color TEXT NOT NULL DEFAULT '#4B3FDE',
        price NUMERIC(12, 2) NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'USD',
        billing_cycle TEXT NOT NULL DEFAULT 'mensual',
        user_limit INT NOT NULL DEFAULT 5,
        features_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        active_subscribers INT NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS usm_project_modules (
        id TEXT PRIMARY KEY,
        code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL DEFAULT 'Operaciones & Stock',
        icon TEXT NOT NULL DEFAULT 'box',
        monthly_price_addon NUMERIC(12, 2) NOT NULL DEFAULT 0,
        min_version TEXT NOT NULL DEFAULT '1.0',
        active_projects_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const planCount = await pool.query('SELECT COUNT(*)::int AS cnt FROM usm_subscription_plans');
    if ((planCount.rows[0]?.cnt ?? 0) === 0) {
      for (const p of DEFAULT_PLANS) {
        await pool.query(
          `INSERT INTO usm_subscription_plans
            (id, name, project_id, project_name, badge_color, price, currency, billing_cycle, user_limit, features_json, active_subscribers, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12)
           ON CONFLICT (id) DO NOTHING`,
          [p.id, p.name, p.projectId, p.projectName, p.badgeColor, p.price, p.currency, p.billingCycle, p.userLimit, JSON.stringify(p.features), p.activeSubscribers, p.status]
        );
      }
    }

    const modCount = await pool.query('SELECT COUNT(*)::int AS cnt FROM usm_project_modules');
    if ((modCount.rows[0]?.cnt ?? 0) === 0) {
      for (const m of DEFAULT_MODULES) {
        await pool.query(
          `INSERT INTO usm_project_modules
            (id, code, name, description, category, icon, monthly_price_addon, min_version, active_projects_json)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)
           ON CONFLICT (id) DO NOTHING`,
          [m.id, m.code, m.name, m.description, m.category, m.icon, m.monthlyPriceAddon, m.minVersion, JSON.stringify(m.activeProjects)]
        );
      }
    }

    initialized = true;
  },

  async bootstrap(): Promise<void> {
    try {
      await this.ensureTables();
      await sessionService.hydrateFromDb();
      await rbacService.hydrateFromDb();
      logger.info('[USM Persistence] Tablas PostgreSQL inicializadas y estado hidratado.');
    } catch (err: any) {
      logger.warn({ err: err.message }, '[USM Persistence] No se pudo hidratar desde PostgreSQL al arranque.');
    }
  },

  async getSubscriptionPlans(): Promise<PersistedSubscriptionPlan[]> {
    await this.ensureTables();
    const pool = await getDbPool();
    const res = await pool.query('SELECT * FROM usm_subscription_plans ORDER BY created_at ASC');
    return res.rows.map((r: any) => ({
      id: r.id,
      name: r.name,
      projectId: r.project_id,
      projectName: r.project_name,
      badgeColor: r.badge_color,
      price: Number(r.price),
      currency: r.currency,
      billingCycle: r.billing_cycle,
      userLimit: Number(r.user_limit),
      features: Array.isArray(r.features_json) ? r.features_json : [],
      activeSubscribers: Number(r.active_subscribers || 0),
      status: r.status
    }));
  },

  async createSubscriptionPlan(data: Partial<PersistedSubscriptionPlan>): Promise<PersistedSubscriptionPlan> {
    await this.ensureTables();
    const pool = await getDbPool();
    const id = data.id || `SUB-${Date.now()}`;
    const plan: PersistedSubscriptionPlan = {
      id,
      name: String(data.name || 'Nuevo Plan').trim(),
      projectId: String(data.projectId || 'PRJ-CUADRE'),
      projectName: String(data.projectName || 'CuadreEnv SaaS'),
      badgeColor: String(data.badgeColor || '#4B3FDE'),
      price: Number(data.price ?? 0),
      currency: String(data.currency || 'USD'),
      billingCycle: (data.billingCycle as any) || 'mensual',
      userLimit: Number(data.userLimit ?? 5),
      features: Array.isArray(data.features) ? data.features : [],
      activeSubscribers: Number(data.activeSubscribers ?? 0),
      status: data.status === 'archived' ? 'archived' : 'active'
    };

    await pool.query(
      `INSERT INTO usm_subscription_plans
        (id, name, project_id, project_name, badge_color, price, currency, billing_cycle, user_limit, features_json, active_subscribers, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12)`,
      [plan.id, plan.name, plan.projectId, plan.projectName, plan.badgeColor, plan.price, plan.currency, plan.billingCycle, plan.userLimit, JSON.stringify(plan.features), plan.activeSubscribers, plan.status]
    );
    return plan;
  },

  async updateSubscriptionPlan(id: string, data: Partial<PersistedSubscriptionPlan>): Promise<PersistedSubscriptionPlan | null> {
    await this.ensureTables();
    const pool = await getDbPool();
    const existing = (await this.getSubscriptionPlans()).find(p => p.id === id);
    if (!existing) return null;

    const updated: PersistedSubscriptionPlan = {
      ...existing,
      ...data,
      id,
      price: data.price !== undefined ? Number(data.price) : existing.price,
      userLimit: data.userLimit !== undefined ? Number(data.userLimit) : existing.userLimit,
      features: Array.isArray(data.features) ? data.features : existing.features
    };

    await pool.query(
      `UPDATE usm_subscription_plans
       SET name=$2, project_id=$3, project_name=$4, badge_color=$5, price=$6, currency=$7,
           billing_cycle=$8, user_limit=$9, features_json=$10::jsonb, active_subscribers=$11,
           status=$12, updated_at=NOW()
       WHERE id=$1`,
      [id, updated.name, updated.projectId, updated.projectName, updated.badgeColor, updated.price, updated.currency, updated.billingCycle, updated.userLimit, JSON.stringify(updated.features), updated.activeSubscribers, updated.status]
    );
    return updated;
  },

  async deleteSubscriptionPlan(id: string): Promise<boolean> {
    await this.ensureTables();
    const pool = await getDbPool();
    const res = await pool.query('DELETE FROM usm_subscription_plans WHERE id = $1', [id]);
    return (res.rowCount ?? 0) > 0;
  },

  async getProjectModules(): Promise<PersistedProjectModule[]> {
    await this.ensureTables();
    const pool = await getDbPool();
    const res = await pool.query('SELECT * FROM usm_project_modules ORDER BY created_at ASC');
    return res.rows.map((r: any) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      description: r.description,
      category: r.category,
      icon: r.icon,
      monthlyPriceAddon: Number(r.monthly_price_addon || 0),
      minVersion: r.min_version,
      activeProjects: Array.isArray(r.active_projects_json) ? r.active_projects_json : []
    }));
  },

  async createProjectModule(data: Partial<PersistedProjectModule>): Promise<PersistedProjectModule> {
    await this.ensureTables();
    const pool = await getDbPool();
    const mod: PersistedProjectModule = {
      id: data.id || `MOD-${Date.now()}`,
      code: String(data.code || `mod_${Date.now()}`).trim().toLowerCase(),
      name: String(data.name || 'Nuevo Módulo').trim(),
      description: String(data.description || ''),
      category: String(data.category || 'Operaciones & Stock'),
      icon: String(data.icon || 'box'),
      monthlyPriceAddon: Number(data.monthlyPriceAddon ?? 0),
      minVersion: String(data.minVersion || '1.0'),
      activeProjects: Array.isArray(data.activeProjects) ? data.activeProjects : ['PRJ-CUADRE']
    };

    await pool.query(
      `INSERT INTO usm_project_modules
        (id, code, name, description, category, icon, monthly_price_addon, min_version, active_projects_json)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)`,
      [mod.id, mod.code, mod.name, mod.description, mod.category, mod.icon, mod.monthlyPriceAddon, mod.minVersion, JSON.stringify(mod.activeProjects)]
    );
    return mod;
  },

  async toggleProjectModule(id: string, projectId: string): Promise<PersistedProjectModule | null> {
    await this.ensureTables();
    const pool = await getDbPool();
    const existing = (await this.getProjectModules()).find(m => m.id === id);
    if (!existing) return null;

    const has = existing.activeProjects.includes(projectId);
    const nextProjects = has
      ? existing.activeProjects.filter(p => p !== projectId)
      : [...existing.activeProjects, projectId];

    await pool.query(
      'UPDATE usm_project_modules SET active_projects_json=$2::jsonb, updated_at=NOW() WHERE id=$1',
      [id, JSON.stringify(nextProjects)]
    );
    return { ...existing, activeProjects: nextProjects };
  },

  async deleteProjectModule(id: string): Promise<boolean> {
    await this.ensureTables();
    const pool = await getDbPool();
    const res = await pool.query('DELETE FROM usm_project_modules WHERE id = $1', [id]);
    return (res.rowCount ?? 0) > 0;
  },

  async getRealtimeAnalytics(): Promise<any> {
    await this.ensureTables();
    const pool = await getDbPool();

    let totalUsers = 0;
    let activeUsers30d = 0;
    let newSignups30d = 0;
    let totalCompanies = 0;
    let activeCompanies = 0;
    const dailySeries: Array<{ date: string; activeUsers: number; newSignups: number }> = [];

    try {
      const uRes = await pool.query(`
        SELECT
          COUNT(*)::int AS total_users,
          COUNT(*) FILTER (WHERE "LastLoginAt" >= NOW() - INTERVAL '30 days')::int AS active_30d,
          COUNT(*) FILTER (WHERE "CreationDate" >= NOW() - INTERVAL '30 days')::int AS signups_30d
        FROM "Users"
        WHERE ("IsDeleted" = false OR "IsDeleted" IS NULL)
      `);
      totalUsers = Number(uRes.rows[0]?.total_users || 0);
      activeUsers30d = Number(uRes.rows[0]?.active_30d || 0);
      newSignups30d = Number(uRes.rows[0]?.signups_30d || 0);

      const cRes = await pool.query(`
        SELECT
          COUNT(*)::int AS total_companies,
          COUNT(*) FILTER (WHERE "Active" = true)::int AS active_companies
        FROM "Companies"
        WHERE ("IsDeleted" = false OR "IsDeleted" IS NULL)
      `);
      totalCompanies = Number(cRes.rows[0]?.total_companies || 0);
      activeCompanies = Number(cRes.rows[0]?.active_companies || 0);

      const dRes = await pool.query(`
        SELECT
          TO_CHAR(d::date, 'YYYY-MM-DD') AS day,
          (SELECT COUNT(*)::int FROM "Users" u WHERE u."LastLoginAt"::date = d::date) AS active_users,
          (SELECT COUNT(*)::int FROM "Users" u WHERE u."CreationDate"::date = d::date) AS new_signups
        FROM generate_series(CURRENT_DATE - INTERVAL '13 days', CURRENT_DATE, INTERVAL '1 day') AS d
        ORDER BY d ASC
      `);
      for (const row of dRes.rows) {
        dailySeries.push({
          date: row.day,
          activeUsers: Number(row.active_users || 0),
          newSignups: Number(row.new_signups || 0)
        });
      }
    } catch (err: any) {
      logger.warn({ err: err.message }, '[USM Analytics] Error consultando métricas de Users/Companies');
    }

    const plans = await this.getSubscriptionPlans();
    const mrr = plans.reduce((acc, p) => acc + p.price * Math.max(p.activeSubscribers, 0), 0);
    const activeTerminalsByCompany = sessionService.getActiveTerminalsCountByCompany();
    const activeTerminals = Object.values(activeTerminalsByCompany).reduce((a, b) => a + b, 0);
    const stickiness = totalUsers > 0 ? Math.round((activeUsers30d / totalUsers) * 100) : 0;

    return {
      kpis: {
        monthlyActive: activeUsers30d,
        monthlyActiveChange: 0,
        stickiness,
        stickinessChange: 0,
        medianSession: 'N/A',
        medianSessionChange: '0%',
        newSignups: newSignups30d,
        newSignupsChange: 0,
        totalRevenue: mrr,
        totalRevenueChange: 0,
        mrr
      },
      totals: {
        totalUsers,
        totalCompanies,
        activeCompanies,
        activeTerminals
      },
      dailySeries,
      plansCount: plans.length,
      generatedAt: new Date().toISOString()
    };
  }
};
