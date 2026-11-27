import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { BookingDataService } from '../../core/services/booking-data.service';
import { UiService } from '../../core/services/ui.service';
import { appointmentsForDay, clientById, professionalById, serviceById, ymd } from '../../data/query';
import { formatTime } from '../../lib/format';
import type { Appointment } from '../../data/types';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { AppointmentModalComponent } from '../../components/bk/appointment-modal.component';

// Business hours rendered as the slot rail (08:00–20:00).
const HOURS = Array.from({ length: 13 }, (_, i) => i + 8);

function addDays(d: Date, n: number) {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

@Component({
  selector: 'app-agenda-page',
  standalone: true,
  imports: [NgTemplateOutlet, TranslocoModule, PageHeaderComponent, IconComponent, AppointmentModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('agenda.title')" [subtitle]="t('agenda.subtitle')" [hasAction]="true">
        <button
          type="button"
          (click)="openCreate(currentDayKey())"
          class="flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <app-icon name="plus" [size]="16" /> {{ t('agenda.new') }}
        </button>
      </app-page-header>

      <!-- Toolbar -->
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <button type="button" (click)="advance(-1)" class="flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800">
            <app-icon name="chevron-left" [size]="16" />
          </button>
          <button type="button" (click)="today()" class="h-9 rounded-lg border border-themed px-3 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">
            {{ t('agenda.today') }}
          </button>
          <button type="button" (click)="advance(1)" class="flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800">
            <app-icon name="chevron-right" [size]="16" />
          </button>
          <span class="ml-2 text-sm font-medium text-heading">{{ rangeLabel() }}</span>
        </div>
        <div class="flex items-center rounded-lg border border-themed p-1">
          <button type="button" (click)="view.set('day')" [class]="'flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium ' + (view() === 'day' ? 'bg-brand-500 text-white' : 'text-body')">
            <app-icon name="calendar" [size]="15" /> {{ t('agenda.dayView') }}
          </button>
          <button type="button" (click)="view.set('week')" [class]="'flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium ' + (view() === 'week' ? 'bg-brand-500 text-white' : 'text-body')">
            <app-icon name="grid" [size]="15" /> {{ t('agenda.weekView') }}
          </button>
        </div>
      </div>

      @if (view() === 'day') {
        <div class="grid gap-5 lg:grid-cols-[1fr_340px]">
          <!-- Hour rail -->
          <div class="surface-card overflow-hidden rounded-2xl border">
            @for (h of hours; track h) {
              <div class="flex items-start gap-3 border-b border-themed px-4 py-3 last:border-0">
                <span class="w-12 shrink-0 pt-0.5 text-xs font-medium text-muted">{{ pad(h) }}:00</span>
                <div class="flex-1 space-y-1.5">
                  @if (byHour(h).length === 0) {
                    <button
                      type="button"
                      (click)="openCreate(currentDayKey())"
                      class="flex h-8 w-full items-center rounded-lg border border-dashed border-themed px-2 text-xs text-muted transition hover:border-brand-300 hover:text-brand-600"
                    >
                      <app-icon name="plus" [size]="13" /> <span class="ml-1">{{ t('agenda.new') }}</span>
                    </button>
                  } @else {
                    @for (a of byHour(h); track a.id) {
                      <ng-container [ngTemplateOutlet]="block" [ngTemplateOutletContext]="{ $implicit: a }" />
                    }
                  }
                </div>
              </div>
            }
          </div>

          <!-- Day list with actions -->
          <div class="surface-card rounded-2xl border p-5">
            <h3 class="text-base font-semibold text-heading">{{ t('dashboard.upcomingTitle') }}</h3>
            <div class="mt-4 space-y-3">
              @if (dayAppointments().length === 0) {
                <p class="py-6 text-center text-sm text-muted">{{ t('agenda.empty') }}</p>
              } @else {
                @for (a of dayAppointments(); track a.id) {
                  <div class="rounded-xl border border-themed p-3">
                    <ng-container [ngTemplateOutlet]="block" [ngTemplateOutletContext]="{ $implicit: a }" />
                    @if (a.status !== 'cancelado' && a.status !== 'concluido') {
                      <div class="mt-2 flex flex-wrap gap-1.5">
                        @if (a.status === 'pendente') {
                          <button type="button" (click)="confirm(a.id)" class="rounded-md bg-brand-500 px-2.5 py-1 text-xs font-medium text-white hover:bg-brand-600">{{ t('agenda.confirm') }}</button>
                        }
                        <button type="button" (click)="complete(a.id)" class="rounded-md border border-success-300 px-2.5 py-1 text-xs font-medium text-success-600 hover:bg-success-50 dark:hover:bg-success-500/10">{{ t('agenda.complete') }}</button>
                        <button type="button" (click)="cancel(a.id)" class="rounded-md border border-error-300 px-2.5 py-1 text-xs font-medium text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10">{{ t('agenda.cancel') }}</button>
                      </div>
                    }
                  </div>
                }
              }
            </div>
          </div>
        </div>
      } @else {
        <div class="surface-card overflow-x-auto rounded-2xl border">
          <div class="grid min-w-[760px] grid-cols-7">
            @for (d of weekDays(); track d.key) {
              <div class="border-r border-themed last:border-r-0">
                <button
                  type="button"
                  (click)="openCreate(d.key)"
                  [class]="'w-full border-b border-themed px-2 py-3 text-center transition hover:bg-gray-50 dark:hover:bg-white/5 ' + (d.isToday ? 'bg-brand-50 dark:bg-brand-500/10' : '')"
                >
                  <p class="text-xs font-medium text-muted">{{ weekdays()[d.weekday] }}</p>
                  <p [class]="'text-lg font-bold ' + (d.isToday ? 'text-brand-600 dark:text-brand-400' : 'text-heading')">{{ d.date }}</p>
                </button>
                <div class="min-h-[320px] space-y-1.5 p-2">
                  @if (d.appts.length === 0) {
                    <p class="pt-6 text-center text-xs text-muted">—</p>
                  } @else {
                    @for (a of d.appts; track a.id) {
                      <ng-container [ngTemplateOutlet]="block" [ngTemplateOutletContext]="{ $implicit: a }" />
                    }
                  }
                </div>
              </div>
            }
          </div>
        </div>
      }

      <app-appointment-modal [open]="modalOpen()" [appointment]="editing()" [defaultDate]="createDate()" (close)="modalOpen.set(false)" />

      <ng-template #block let-a>
        <button
          type="button"
          (click)="openEdit(a)"
          [class]="
            'w-full rounded-lg border-l-4 p-2.5 text-left text-xs transition hover:shadow-theme-sm ' +
            (a.status === 'cancelado'
              ? 'border-error-400 bg-error-50 opacity-60 dark:bg-error-500/10'
              : a.status === 'concluido'
                ? 'border-success-400 bg-success-50 dark:bg-success-500/10'
                : a.status === 'confirmado'
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10'
                  : 'border-warning-400 bg-warning-50 dark:bg-warning-500/10')
          "
        >
          <p class="font-semibold text-heading">{{ time(a.datetime) }} · {{ svc(a.serviceId)?.name }}</p>
          <p class="mt-0.5 truncate text-muted">{{ client(a.clientId)?.name }} — {{ pro(a.professionalId)?.name }}</p>
        </button>
      </ng-template>
    </ng-container>
  `,
})
export class AgendaPageComponent {
  private data = inject(BookingDataService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  readonly hours = HOURS;
  view = signal<'day' | 'week'>('day');
  cursor = signal<Date>(new Date());
  modalOpen = signal(false);
  editing = signal<Appointment | null>(null);
  createDate = signal<string | undefined>(undefined);

  protected weekdays = computed(() => (this.transloco.translateObject('calendar.weekdays') as string[]) ?? []);

  protected currentDayKey = computed(() => ymd(this.cursor()));
  protected dayAppointments = computed(() => appointmentsForDay(this.data.appointments(), this.currentDayKey()));

  protected weekDays = computed(() => {
    const start = new Date(this.cursor());
    const diff = (start.getDay() + 6) % 7; // Monday start
    start.setDate(start.getDate() - diff);
    const todayKey = ymd(new Date());
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(start, i);
      const key = ymd(d);
      return {
        key,
        date: d.getDate(),
        weekday: d.getDay(),
        isToday: key === todayKey,
        appts: appointmentsForDay(this.data.appointments(), key),
      };
    });
  });

  protected rangeLabel = computed(() => {
    const lang = this.transloco.getActiveLang();
    if (this.view() === 'day') {
      return this.cursor().toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' });
    }
    const w = this.weekDays();
    const a = new Date(w[0].key).toLocaleDateString(lang, { day: 'numeric', month: 'short' });
    const b = new Date(w[6].key).toLocaleDateString(lang, { day: 'numeric', month: 'short' });
    return `${a} – ${b}`;
  });

  byHour(h: number) {
    return this.dayAppointments().filter((a) => new Date(a.datetime).getHours() === h);
  }

  advance(n: number) {
    this.cursor.set(addDays(this.cursor(), this.view() === 'day' ? n : n * 7));
  }
  today() {
    this.cursor.set(new Date());
  }

  openCreate(date?: string) {
    this.editing.set(null);
    this.createDate.set(date);
    this.modalOpen.set(true);
  }
  openEdit(a: Appointment) {
    this.editing.set(a);
    this.createDate.set(undefined);
    this.modalOpen.set(true);
  }

  confirm(id: number) {
    this.data.setStatus(id, 'confirmado');
    this.ui.notifySuccess(this.transloco.translate('agenda.statusUpdated'));
  }
  complete(id: number) {
    this.data.setStatus(id, 'concluido');
    this.ui.notifySuccess(this.transloco.translate('agenda.statusUpdated'));
  }
  cancel(id: number) {
    this.data.setStatus(id, 'cancelado');
    this.ui.notifySuccess(this.transloco.translate('agenda.statusUpdated'));
  }

  svc(id: number) {
    return serviceById(this.data.services(), id);
  }
  pro(id: number) {
    return professionalById(this.data.professionals(), id);
  }
  client(id: number) {
    return clientById(this.data.clients(), id);
  }
  time(iso: string) {
    return formatTime(iso, this.transloco.getActiveLang());
  }
  pad(n: number) {
    return String(n).padStart(2, '0');
  }

  constructor() {
    usePageTitle('agenda.title');
  }
}
