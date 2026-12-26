const CATEGORY_LABELS: Record<string, string> = {
  qr: 'QR confirmado',
  qr_or_transfer: 'QR o transferencia',
  interest: 'Intereses',
  returned: 'Dinero devuelto',
  payroll: 'Sueldos y adelantos',
  ingredients: 'Insumos',
  drinks: 'Bebidas',
  rent: 'Alquiler',
  advertising: 'Publicidad',
  delivery: 'Delivery y Yango',
  utilities: 'Servicios básicos',
  refunds: 'Devoluciones y cambios',
  health: 'Salud',
  supplies: 'Materiales',
  bank: 'Banco',
  review: 'Por revisar',
}

export const categoryLabel = (key: string) => CATEGORY_LABELS[key] ?? key
