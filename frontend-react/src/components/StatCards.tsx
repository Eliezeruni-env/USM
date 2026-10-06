import React from 'react';
import { useUsers } from '../context/UserContext';
import {
  IconUserSingle,
  IconCheck,
  IconX,
  IconClock
} from './icons/FeatherIcons';

export default function StatCards() {
  const { stats } = useUsers();

  return (
    <div className="stats">
      {/* Total usuarios */}
      <div className="stat-card">
        <div className="stat-icon" style={{ background: 'var(--purple-tint)' }}>
          <IconUserSingle size={18} color="var(--purple-deep)" />
        </div>
        <div>
          <div className="stat-k">Total usuarios</div>
          <div className="stat-v">{stats.total}</div>
        </div>
      </div>

      {/* Activos */}
      <div className="stat-card">
        <div className="stat-icon" style={{ background: 'var(--green-tint)' }}>
          <IconCheck size={18} color="var(--green-deep)" />
        </div>
        <div>
          <div className="stat-k">Activos</div>
          <div className="stat-v">{stats.active}</div>
        </div>
      </div>

      {/* Inactivos */}
      <div className="stat-card">
        <div className="stat-icon" style={{ background: 'var(--gray-tint)' }}>
          <IconX size={18} color="var(--gray-deep)" />
        </div>
        <div>
          <div className="stat-k">Inactivos</div>
          <div className="stat-v">{stats.inactive}</div>
        </div>
      </div>

      {/* Eliminados */}
      <div className="stat-card">
        <div className="stat-icon" style={{ background: 'var(--amber-tint)' }}>
          <IconClock size={18} color="var(--amber-deep)" />
        </div>
        <div>
          <div className="stat-k">Eliminados</div>
          <div className="stat-v">{stats.deleted}</div>
        </div>
      </div>
    </div>
  );
}
