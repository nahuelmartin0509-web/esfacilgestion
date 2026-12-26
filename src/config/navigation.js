import {
  CalendarDays,
  CheckSquare,
  Globe,
  Instagram,
  Lightbulb,
  Users,
  Wallet,
} from 'lucide-react';

/**
 * Configuración central de módulos y permisos por rol.
 * - admin: accede a todos los módulos operativos, financieros y comerciales.
 * - vendedor: vista enfocada en seguimiento de cierres y tablero comercial (mensajes, cierres y comisiones).
 */
export const NAV_MODULES = [
  {
    id: 'hoy',
    label: 'Hoy / Tareas',
    shortLabel: 'Hoy',
    description: 'Tareas del día, pendientes de ayer y pipeline rápido de clientes',
    icon: CheckSquare,
    roles: ['admin'],
    section: 'Operación',
  },
  {
    id: 'proyectos',
    label: 'Proyectos Webs',
    shortLabel: 'Proyectos',
    description: 'Sitios web activos, enlaces directos y fechas de cobro',
    icon: Globe,
    roles: ['admin'],
    section: 'Operación',
  },
  {
    id: 'finanzas',
    label: 'Ventas y Finanzas',
    shortLabel: 'Finanzas',
    description: 'Esquema 60% / 40%, abonos mensuales y contratos',
    icon: Wallet,
    roles: ['admin'],
    section: 'Finanzas',
  },
  {
    id: 'calendario',
    label: 'Calendario',
    shortLabel: 'Calendario',
    description: 'Sincronización automática de cobros, vencimientos y tareas',
    icon: CalendarDays,
    roles: ['admin'],
    section: 'Finanzas',
  },
  {
    id: 'seguimiento',
    label: 'Cierres Pendientes',
    shortLabel: 'Seguimiento',
    description: 'CRM visual de prospectos (reemplazo de Instagram)',
    icon: Instagram,
    roles: ['admin', 'vendedor'],
    section: 'Comercial',
  },
  {
    id: 'vendedores',
    label: 'Vendedores',
    shortLabel: 'Vendedores',
    description: 'Mensajes enviados, cierres logrados y comisiones',
    icon: Users,
    roles: ['admin', 'vendedor'],
    section: 'Comercial',
  },
  {
    id: 'ideas',
    label: 'Tablero de Ideas',
    shortLabel: 'Ideas',
    description: 'Referencias, Reels, webs e inspiración por cliente o agencia',
    icon: Lightbulb,
    roles: ['admin'],
    section: 'Creativo',
  },
];

export function getAllowedModules(role = 'admin') {
  return NAV_MODULES.filter((mod) => mod.roles.includes(role));
}

export function getDefaultModuleForRole(role = 'admin') {
  return role === 'vendedor' ? 'seguimiento' : 'hoy';
}
