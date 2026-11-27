import type {
  Appointment,
  AppointmentStatus,
  Client,
  Professional,
  Service,
  ServiceCategory,
} from './types';

// ---- Lookups ------------------------------------------------------------

export function serviceById(list: Service[], id: number): Service | undefined {
  return list.find((s) => s.id === id);
}

export function serviceBySlug(list: Service[], slug: string): Service | undefined {
  return list.find((s) => s.slug === slug);
}

export function professionalById(list: Professional[], id: number): Professional | undefined {
  return list.find((p) => p.id === id);
}

export function clientById(list: Client[], id: number): Client | undefined {
  return list.find((c) => c.id === id);
}

/** Professionals that can perform a given service (and are active). */
export function professionalsForService(pros: Professional[], serviceId: number): Professional[] {
  return pros.filter((p) => p.active && p.serviceIds.includes(serviceId));
}

// ---- Service search / filter -------------------------------------------

export function searchServices(list: Service[], query: string): Service[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter(
    (s) => s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)
  );
}

export function servicesByCategory(list: Service[]): Record<ServiceCategory, Service[]> {
  const out = {} as Record<ServiceCategory, Service[]>;
  for (const s of list) {
    (out[s.category] ??= []).push(s);
  }
  return out;
}

export const CATEGORIES: ServiceCategory[] = ['cabelo', 'barba', 'estetica', 'unhas', 'massagem', 'saude'];

// ---- Date helpers -------------------------------------------------------

/** Local YYYY-MM-DD key for a Date. */
export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Build a Date at local midnight from a YYYY-MM-DD string. */
export function dateFromYmd(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isSameDay(iso: string, key: string): boolean {
  return iso.slice(0, 10) === key || ymd(new Date(iso)) === key;
}

export function isToday(iso: string): boolean {
  return ymd(new Date(iso)) === ymd(new Date());
}

function minutesToLabel(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// ---- Slot generation ----------------------------------------------------

export interface Slot {
  /** "HH:mm" start label */
  label: string;
  /** minutes from midnight */
  start: number;
  /** true when free (fits in the work window and doesn't overlap a booking) */
  available: boolean;
}

/**
 * Generate the bookable time slots for a professional on a given day.
 *
 * A slot is produced every `step` minutes from the start of the work window.
 * A slot is available when:
 *   - the service fits entirely inside the work window, and
 *   - it does not overlap any of the professional's existing (non-cancelled)
 *     appointments that day.
 */
export function generateSlots(
  professional: Professional,
  service: Service,
  dayKey: string,
  appointments: Appointment[],
  step = 30
): Slot[] {
  const date = dateFromYmd(dayKey);
  const weekday = date.getDay();
  const window = professional.schedule[weekday];
  if (!window) return [];

  const [startH, endH] = window;
  const open = startH * 60;
  const close = endH * 60;

  // Busy intervals (in minutes from midnight) for this pro on this day.
  const busy = appointments
    .filter(
      (a) =>
        a.professionalId === professional.id &&
        a.status !== 'cancelado' &&
        ymd(new Date(a.datetime)) === dayKey
    )
    .map((a) => {
      const d = new Date(a.datetime);
      const s = d.getHours() * 60 + d.getMinutes();
      return [s, s + a.duration] as const;
    });

  // Don't offer past slots when the chosen day is today.
  const now = new Date();
  const isTodayKey = dayKey === ymd(now);
  const nowMins = now.getHours() * 60 + now.getMinutes();

  const slots: Slot[] = [];
  for (let t = open; t + service.duration <= close; t += step) {
    const overlaps = busy.some(([bs, be]) => t < be && t + service.duration > bs);
    const past = isTodayKey && t <= nowMins;
    slots.push({ label: minutesToLabel(t), start: t, available: !overlaps && !past });
  }
  return slots;
}

/** Count of available slots — handy for the calendar day indicator. */
export function availableSlotCount(
  professional: Professional,
  service: Service,
  dayKey: string,
  appointments: Appointment[]
): number {
  return generateSlots(professional, service, dayKey, appointments).filter((s) => s.available).length;
}

// ---- Appointment queries ------------------------------------------------

export function appointmentsForDay(list: Appointment[], dayKey: string): Appointment[] {
  return list
    .filter((a) => ymd(new Date(a.datetime)) === dayKey)
    .sort((a, b) => +new Date(a.datetime) - +new Date(b.datetime));
}

export function appointmentsForClient(list: Appointment[], clientId: number): Appointment[] {
  return list
    .filter((a) => a.clientId === clientId)
    .sort((a, b) => +new Date(b.datetime) - +new Date(a.datetime));
}

export function upcomingAppointments(list: Appointment[], limit?: number): Appointment[] {
  const now = Date.now();
  const out = list
    .filter((a) => +new Date(a.datetime) >= now && a.status !== 'cancelado')
    .sort((a, b) => +new Date(a.datetime) - +new Date(b.datetime));
  return limit ? out.slice(0, limit) : out;
}

export function pastAppointments(list: Appointment[]): Appointment[] {
  const now = Date.now();
  return list
    .filter((a) => +new Date(a.datetime) < now || a.status === 'concluido' || a.status === 'cancelado')
    .sort((a, b) => +new Date(b.datetime) - +new Date(a.datetime));
}

// ---- Dashboard metrics --------------------------------------------------

export interface BookingMetrics {
  today: number;
  week: number;
  /** revenue from confirmed/completed appointments this week */
  revenue: number;
  /** occupancy rate 0..100 for today */
  occupancy: number;
}

function startOfWeek(d: Date): Date {
  const out = new Date(d);
  const day = out.getDay();
  const diff = (day + 6) % 7; // Monday as first day
  out.setDate(out.getDate() - diff);
  out.setHours(0, 0, 0, 0);
  return out;
}

export function computeMetrics(
  appointments: Appointment[],
  professionals: Professional[]
): BookingMetrics {
  const todayKey = ymd(new Date());
  const weekStart = startOfWeek(new Date());
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const today = appointments.filter(
    (a) => ymd(new Date(a.datetime)) === todayKey && a.status !== 'cancelado'
  ).length;

  const inWeek = appointments.filter((a) => {
    const t = +new Date(a.datetime);
    return t >= +weekStart && t < +weekEnd && a.status !== 'cancelado';
  });

  const revenue = inWeek
    .filter((a) => a.status === 'confirmado' || a.status === 'concluido')
    .reduce((s, a) => s + a.price, 0);

  // Occupancy today: booked minutes vs. total available minutes across pros.
  const weekday = new Date().getDay();
  const totalMinutes = professionals
    .filter((p) => p.active)
    .reduce((sum, p) => {
      const w = p.schedule[weekday];
      return sum + (w ? (w[1] - w[0]) * 60 : 0);
    }, 0);
  const bookedMinutes = appointments
    .filter((a) => ymd(new Date(a.datetime)) === todayKey && a.status !== 'cancelado')
    .reduce((s, a) => s + a.duration, 0);
  const occupancy = totalMinutes > 0 ? Math.round((bookedMinutes / totalMinutes) * 100) : 0;

  return { today, week: inWeek.length, revenue, occupancy };
}

/** Counts of appointments grouped by service (top requested). */
export function countByService(
  appointments: Appointment[],
  services: Service[],
  limit = 5
): { service: Service; count: number }[] {
  const counts = new Map<number, number>();
  for (const a of appointments) {
    if (a.status === 'cancelado') continue;
    counts.set(a.serviceId, (counts.get(a.serviceId) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([id, count]) => ({ service: serviceById(services, id)!, count }))
    .filter((x) => x.service)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function countByStatus(appointments: Appointment[]): Record<AppointmentStatus, number> {
  const out: Record<AppointmentStatus, number> = { pendente: 0, confirmado: 0, concluido: 0, cancelado: 0 };
  for (const a of appointments) out[a.status]++;
  return out;
}
