import { Injectable, effect, signal } from '@angular/core';
import { APPOINTMENTS, CLIENTS, PROFESSIONALS, SERVICES, serviceImage } from '../../data/mock';
import type { Appointment, AppointmentStatus, Client, Professional, Service } from '../../data/types';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const STORAGE_KEY = 'bk-data';

interface Persisted {
  services: Service[];
  professionals: Professional[];
  appointments: Appointment[];
  clients: Client[];
}

function load(): Persisted {
  const fallback: Persisted = {
    services: SERVICES,
    professionals: PROFESSIONALS,
    appointments: APPOINTMENTS,
    clients: CLIENTS,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { state?: Partial<Persisted> } & Partial<Persisted>;
      const s = parsed.state ?? parsed;
      return { ...fallback, ...s };
    }
  } catch {}
  return fallback;
}

let seq = 5000;
const nextId = () => ++seq;

@Injectable({ providedIn: 'root' })
export class BookingDataService {
  private initial = load();

  readonly services = signal<Service[]>(this.initial.services);
  readonly professionals = signal<Professional[]>(this.initial.professionals);
  readonly appointments = signal<Appointment[]>(this.initial.appointments);
  readonly clients = signal<Client[]>(this.initial.clients);

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            services: this.services(),
            professionals: this.professionals(),
            appointments: this.appointments(),
            clients: this.clients(),
          })
        );
      } catch {}
    });
  }

  // ---- Services ----------------------------------------------------------
  addService(s: Omit<Service, 'id' | 'slug' | 'photo'> & { photo?: string }): Service {
    const id = nextId();
    const service: Service = {
      ...s,
      id,
      slug: `${slugify(s.name)}-${id}`,
      photo: s.photo ?? serviceImage(`${id}`),
    };
    this.services.update((arr) => [service, ...arr]);
    return service;
  }
  updateService(id: number, patch: Partial<Service>) {
    this.services.update((arr) => arr.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }
  toggleServiceActive(id: number) {
    this.services.update((arr) => arr.map((s) => (s.id === id ? { ...s, active: !s.active } : s)));
  }
  removeService(id: number) {
    this.services.update((arr) => arr.filter((s) => s.id !== id));
  }

  // ---- Professionals -----------------------------------------------------
  addProfessional(p: Omit<Professional, 'id' | 'slug'>): Professional {
    const id = nextId();
    const pro: Professional = { ...p, id, slug: `${slugify(p.name)}-${id}` };
    this.professionals.update((arr) => [pro, ...arr]);
    return pro;
  }
  updateProfessional(id: number, patch: Partial<Professional>) {
    this.professionals.update((arr) => arr.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }
  toggleProfessionalActive(id: number) {
    this.professionals.update((arr) => arr.map((p) => (p.id === id ? { ...p, active: !p.active } : p)));
  }

  // ---- Clients -----------------------------------------------------------
  addClient(c: Omit<Client, 'id' | 'avatar' | 'since'> & { avatar?: string }): Client {
    const id = nextId();
    const client: Client = {
      ...c,
      id,
      avatar: c.avatar ?? `https://images.unsplash.com/photo-${'1500648767791-00dcc994a43e,1494790108377-be9c29b29330,1507003211169-0a1dd7228f2d,1438761681033-6461ffad8d80,1633332755192-727a05c4013d,1573496359142-b8d87734a5a2'.split(',')[id % 6]}?w=120&h=120&fit=crop&q=70&auto=format`,
      since: new Date().toISOString().slice(0, 10),
    };
    this.clients.update((arr) => [client, ...arr]);
    return client;
  }

  // ---- Appointments ------------------------------------------------------
  createAppointment(a: Omit<Appointment, 'id'>): Appointment {
    const id = nextId();
    const appointment: Appointment = { ...a, id };
    this.appointments.update((arr) => [appointment, ...arr]);
    return appointment;
  }
  updateAppointment(id: number, patch: Partial<Appointment>) {
    this.appointments.update((arr) => arr.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }
  setStatus(id: number, status: AppointmentStatus) {
    this.appointments.update((arr) => arr.map((a) => (a.id === id ? { ...a, status } : a)));
  }
  removeAppointment(id: number) {
    this.appointments.update((arr) => arr.filter((a) => a.id !== id));
  }

  reset() {
    this.services.set(SERVICES);
    this.professionals.set(PROFESSIONALS);
    this.appointments.set(APPOINTMENTS);
    this.clients.set(CLIENTS);
  }
}

export { serviceImage };
