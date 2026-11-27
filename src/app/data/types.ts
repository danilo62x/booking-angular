// Domain model for the booking / appointment template. Human-readable labels
// (categories, statuses, weekday names) render via i18n keys; raw values
// (service names, prices, professional names, client contacts) live in the
// mock data and stores directly.

export type ServiceCategory = 'cabelo' | 'barba' | 'estetica' | 'unhas' | 'massagem' | 'saude';

export interface Service {
  id: number;
  slug: string;
  name: string;
  category: ServiceCategory;
  /** duration in minutes */
  duration: number;
  /** price in the active currency (mock values are BRL) */
  price: number;
  description: string;
  /** picsum seed -> photo URL via serviceImage() */
  photo: string;
  active: boolean;
  /** professional ids that perform this service */
  professionalIds: number[];
}

/** A weekly work schedule: for each weekday (0=Sun..6=Sat) an optional
 *  [startHour, endHour] window in 24h decimal hours, or null when off. */
export type WorkSchedule = Record<number, [number, number] | null>;

export interface Professional {
  id: number;
  slug: string;
  name: string;
  avatar: string;
  /** i18n key suffix under `specialties.<specialty>` */
  specialty: string;
  bio: string;
  rating: number;
  /** service ids this professional can perform */
  serviceIds: number[];
  schedule: WorkSchedule;
  active: boolean;
}

export type AppointmentStatus = 'pendente' | 'confirmado' | 'concluido' | 'cancelado';

export interface Appointment {
  id: number;
  serviceId: number;
  professionalId: number;
  clientId: number;
  /** ISO date-time (start) */
  datetime: string;
  /** snapshot of duration in minutes */
  duration: number;
  status: AppointmentStatus;
  /** snapshot of price */
  price: number;
  notes: string;
}

export interface Client {
  id: number;
  name: string;
  email: string;
  phone: string;
  avatar: string;
  /** ISO date of first appointment / signup */
  since: string;
  notes: string;
}
