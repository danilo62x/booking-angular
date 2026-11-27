import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { BookingDataService } from '../../core/services/booking-data.service';
import { BookingService } from '../../core/services/booking.service';
import { UiService } from '../../core/services/ui.service';
import {
  generateSlots,
  professionalById,
  professionalsForService,
  serviceById,
  serviceBySlug,
} from '../../data/query';
import { formatCurrency, formatDate } from '../../lib/format';
import { IconComponent } from '../../components/ui/icon-base.component';
import { AvatarComponent } from '../../components/ui/avatar.component';
import { StepIndicatorComponent } from '../../components/bk/step-indicator.component';
import { ProfessionalCardComponent } from '../../components/bk/professional-card.component';
import { CalendarGridComponent } from '../../components/bk/calendar-grid.component';
import { TimeSlotPickerComponent } from '../../components/bk/time-slot-picker.component';

const STEP_KEYS = [
  'booking.steps.service',
  'booking.steps.professional',
  'booking.steps.datetime',
  'booking.steps.details',
  'booking.steps.confirm',
];

@Component({
  selector: 'app-booking-page',
  standalone: true,
  imports: [
    FormsModule, RouterLink, TranslocoModule, IconComponent, AvatarComponent,
    StepIndicatorComponent, ProfessionalCardComponent, CalendarGridComponent, TimeSlotPickerComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *transloco="let t" class="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div class="mb-8 text-center">
        <h1 class="text-2xl font-bold text-heading sm:text-3xl">{{ t('booking.title') }}</h1>
        <p class="mt-2 text-muted">{{ t('booking.subtitle') }}</p>
      </div>

      @if (wizard.step() < 4) {
        <div class="mb-8">
          <app-step-indicator [steps]="stepKeys" [current]="wizard.step()" (step)="wizard.setStep($event)" />
        </div>
      }

      <div class="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div class="min-w-0">
          <!-- Step 0 — service -->
          @if (wizard.step() === 0) {
            <div>
              <h2 class="mb-5 text-lg font-semibold text-heading">{{ t('booking.chooseService') }}</h2>
              <div class="grid gap-5 sm:grid-cols-2">
                @for (s of activeServices(); track s.id) {
                  <button
                    type="button"
                    (click)="wizard.setService(s.id); wizard.next()"
                    [class]="
                      'surface-card flex items-center gap-4 rounded-2xl border p-4 text-left transition hover:border-brand-300 ' +
                      (wizard.serviceId() === s.id ? 'border-brand-500 ring-1 ring-brand-500' : '')
                    "
                  >
                    <img [src]="s.photo" alt="" class="h-16 w-16 shrink-0 rounded-xl object-cover" />
                    <div class="min-w-0 flex-1">
                      <p class="truncate font-semibold text-heading">{{ s.name }}</p>
                      <p class="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                        <app-icon name="clock" [size]="13" /> {{ s.duration }} {{ t('common.minutes') }}
                      </p>
                      <p class="mt-1 text-sm font-semibold text-brand-600 dark:text-brand-400">{{ price(s.price) }}</p>
                    </div>
                  </button>
                }
              </div>
            </div>
          }

          <!-- Step 1 — professional -->
          @if (wizard.step() === 1 && service()) {
            <div>
              <h2 class="mb-5 text-lg font-semibold text-heading">{{ t('booking.chooseProfessional') }}</h2>
              <div class="grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  (click)="wizard.setProfessional(null)"
                  [class]="
                    'surface-card flex items-center gap-4 rounded-2xl border p-4 text-left transition hover:border-brand-300 ' +
                    (wizard.professionalId() === null ? 'border-brand-500 ring-1 ring-brand-500' : '')
                  "
                >
                  <span class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                    <app-icon name="users" [size]="24" />
                  </span>
                  <div class="min-w-0">
                    <p class="font-semibold text-heading">{{ t('booking.anyProfessional') }}</p>
                    <p class="text-sm text-muted">{{ t('booking.anyProfessionalDesc') }}</p>
                  </div>
                </button>
                @for (p of eligiblePros(); track p.id) {
                  <app-professional-card
                    [professional]="p"
                    [selectable]="true"
                    [selected]="wizard.professionalId() === p.id"
                    (select)="wizard.setProfessional($event.id)"
                  />
                }
              </div>
            </div>
          }

          <!-- Step 2 — date & time -->
          @if (wizard.step() === 2 && service()) {
            <div class="grid gap-6 md:grid-cols-2">
              <div class="surface-card rounded-2xl border p-5">
                <h2 class="mb-4 text-lg font-semibold text-heading">{{ t('booking.chooseDate') }}</h2>
                <app-calendar-grid [value]="wizard.date()" [minToday]="true" (onSelect)="wizard.setDate($event)" />
              </div>
              <div class="surface-card rounded-2xl border p-5">
                <h2 class="mb-4 text-lg font-semibold text-heading">{{ t('booking.chooseTime') }}</h2>
                @if (wizard.date()) {
                  <app-time-slot-picker [slots]="slots()" [value]="wizard.time()" (onSelect)="wizard.setTime($event)" />
                } @else {
                  <p class="py-10 text-center text-sm text-muted">{{ t('booking.selectDateFirst') }}</p>
                }
              </div>
            </div>
          }

          <!-- Step 3 — details -->
          @if (wizard.step() === 3) {
            <div class="surface-card max-w-xl rounded-2xl border p-6">
              <h2 class="mb-5 text-lg font-semibold text-heading">{{ t('booking.yourDetails') }}</h2>
              <div class="space-y-4">
                <div>
                  <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('booking.name') }}</label>
                  <input [ngModel]="wizard.contact().name" (ngModelChange)="wizard.setContact({ name: $event })" [class]="inputCls" placeholder="João Silva" />
                </div>
                <div class="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('booking.email') }}</label>
                    <input type="email" [ngModel]="wizard.contact().email" (ngModelChange)="wizard.setContact({ email: $event })" [class]="inputCls" placeholder="joao@email.com" />
                  </div>
                  <div>
                    <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('booking.phone') }}</label>
                    <input [ngModel]="wizard.contact().phone" (ngModelChange)="wizard.setContact({ phone: $event })" [class]="inputCls" placeholder="+55 11 90000-0000" />
                  </div>
                </div>
                <div>
                  <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('booking.notes') }}</label>
                  <textarea
                    [ngModel]="wizard.contact().notes"
                    (ngModelChange)="wizard.setContact({ notes: $event })"
                    rows="3"
                    [placeholder]="t('booking.notesPlaceholder')"
                    class="w-full rounded-lg border border-themed bg-card-bg px-3.5 py-2.5 text-sm text-body focus-ring surface-card placeholder:text-muted"
                  ></textarea>
                </div>
              </div>
            </div>
          }

          <!-- Step 4 — success -->
          @if (wizard.step() === 4) {
            <div class="surface-card mx-auto max-w-lg rounded-2xl border p-8 text-center">
              <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-success-50 text-success-500 dark:bg-success-500/15">
                <app-icon name="check-circle" [size]="32" />
              </span>
              <h2 class="mt-5 text-xl font-bold text-heading">{{ t('booking.successTitle') }}</h2>
              <p class="mt-2 text-sm text-muted">{{ t('booking.successDesc') }}</p>

              <div class="mt-6 rounded-xl border border-themed p-4 text-left text-sm">
                <div class="flex items-center justify-between gap-3">
                  <span class="text-muted">{{ t('booking.summaryService') }}</span>
                  <span [class]="'text-right font-medium ' + (service() ? 'text-heading' : 'text-muted')">{{ service()?.name || t('booking.notSelected') }}</span>
                </div>
                <div class="mt-3 flex items-center justify-between gap-3">
                  <span class="text-muted">{{ t('booking.summaryProfessional') }}</span>
                  <span [class]="'text-right font-medium ' + (effectivePro() ? 'text-heading' : 'text-muted')">{{ effectivePro()?.name || t('booking.notSelected') }}</span>
                </div>
                <div class="mt-3 flex items-center justify-between gap-3">
                  <span class="text-muted">{{ t('booking.summaryDate') }}</span>
                  <span [class]="'text-right font-medium ' + (wizard.date() ? 'text-heading' : 'text-muted')">{{ dateLabel() || t('booking.notSelected') }}</span>
                </div>
                <div class="mt-3 flex items-center justify-between gap-3">
                  <span class="text-muted">{{ t('booking.summaryTime') }}</span>
                  <span [class]="'text-right font-medium ' + (wizard.time() ? 'text-heading' : 'text-muted')">{{ wizard.time() || t('booking.notSelected') }}</span>
                </div>
              </div>

              <div class="mt-6 flex flex-col gap-3 sm:flex-row">
                <a routerLink="/meus-agendamentos" class="flex h-11 flex-1 items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600">
                  {{ t('booking.viewMyBookings') }}
                </a>
                <button type="button" (click)="bookAnother()" class="flex h-11 flex-1 items-center justify-center rounded-lg border border-themed text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">
                  {{ t('booking.bookAnother') }}
                </button>
              </div>
            </div>
          }

          <!-- Navigation buttons -->
          @if (wizard.step() < 4) {
            <div class="mt-8 flex items-center justify-between">
              <button
                type="button"
                (click)="wizard.back()"
                [disabled]="wizard.step() === 0"
                class="flex h-11 items-center gap-2 rounded-lg border border-themed px-5 text-sm font-medium text-body transition hover:bg-gray-50 disabled:opacity-40 dark:hover:bg-gray-800"
              >
                <app-icon name="arrow-left" [size]="16" /> {{ t('common.back') }}
              </button>
              @if (wizard.step() === 3) {
                <button
                  type="button"
                  (click)="handleConfirm()"
                  [disabled]="!canNext()"
                  class="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-40"
                >
                  <app-icon name="check" [size]="16" /> {{ t('booking.confirmButton') }}
                </button>
              } @else {
                <button
                  type="button"
                  (click)="wizard.next()"
                  [disabled]="!canNext()"
                  class="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-40"
                >
                  {{ t('common.continue') }} <app-icon name="arrow-right" [size]="16" />
                </button>
              }
            </div>
          }
        </div>

        <!-- Sidebar summary -->
        @if (wizard.step() < 4) {
          <aside class="lg:sticky lg:top-24 lg:h-fit">
            <div class="surface-card rounded-2xl border p-5">
              <h3 class="text-base font-semibold text-heading">{{ t('booking.summary') }}</h3>
              <dl class="mt-4 space-y-3 text-sm">
                <div class="flex items-center justify-between gap-3">
                  <dt class="text-muted">{{ t('booking.summaryService') }}</dt>
                  <dd [class]="'text-right font-medium ' + (service() ? 'text-heading' : 'text-muted')">{{ service()?.name || t('booking.notSelected') }}</dd>
                </div>
                <div class="flex items-center justify-between gap-3">
                  <dt class="text-muted">{{ t('booking.summaryProfessional') }}</dt>
                  <dd [class]="'text-right font-medium ' + (proSummary() ? 'text-heading' : 'text-muted')">{{ proSummary() || t('booking.notSelected') }}</dd>
                </div>
                <div class="flex items-center justify-between gap-3">
                  <dt class="text-muted">{{ t('booking.summaryDate') }}</dt>
                  <dd [class]="'text-right font-medium ' + (wizard.date() ? 'text-heading' : 'text-muted')">{{ dateLabel() || t('booking.notSelected') }}</dd>
                </div>
                <div class="flex items-center justify-between gap-3">
                  <dt class="text-muted">{{ t('booking.summaryTime') }}</dt>
                  <dd [class]="'text-right font-medium ' + (wizard.time() ? 'text-heading' : 'text-muted')">{{ wizard.time() || t('booking.notSelected') }}</dd>
                </div>
                @if (service(); as s) {
                  <div class="flex items-center justify-between gap-3">
                    <dt class="text-muted">{{ t('booking.summaryDuration') }}</dt>
                    <dd class="text-right font-medium text-heading">{{ s.duration }} {{ t('common.minutes') }}</dd>
                  </div>
                }
              </dl>
              @if (service(); as s) {
                <div class="mt-4 flex items-center justify-between border-t border-themed pt-4">
                  <span class="text-sm font-medium text-heading">{{ t('booking.summaryTotal') }}</span>
                  <span class="text-lg font-bold text-brand-600 dark:text-brand-400">{{ price(s.price) }}</span>
                </div>
              }
              @if (effectivePro(); as p) {
                <div class="mt-4 flex items-center gap-2 border-t border-themed pt-4">
                  <app-avatar [src]="p.avatar" [name]="p.name" size="sm" />
                  <div class="min-w-0">
                    <p class="truncate text-sm font-medium text-heading">{{ p.name }}</p>
                    <p class="truncate text-xs text-muted">{{ t('specialties.' + p.specialty) }}</p>
                  </div>
                </div>
              }
            </div>
          </aside>
        }
      </div>
    </div>
  `,
})
export class BookingPageComponent {
  protected wizard = inject(BookingService);
  private data = inject(BookingDataService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly stepKeys = STEP_KEYS;
  protected readonly inputCls =
    'h-11 w-full rounded-lg border border-themed bg-card-bg px-3.5 text-sm text-body focus-ring surface-card placeholder:text-muted';

  protected activeServices = computed(() => this.data.services().filter((s) => s.active));
  protected service = computed(() => serviceById(this.data.services(), this.wizard.serviceId() ?? -1) ?? null);
  protected eligiblePros = computed(() => {
    const s = this.service();
    return s ? professionalsForService(this.data.professionals(), s.id) : [];
  });
  protected effectivePro = computed(() => {
    const pid = this.wizard.professionalId();
    if (pid != null) return professionalById(this.data.professionals(), pid) ?? null;
    return this.eligiblePros()[0] ?? null;
  });
  protected slots = computed(() => {
    const s = this.service();
    const p = this.effectivePro();
    const d = this.wizard.date();
    if (!s || !p || !d) return [];
    return generateSlots(p, s, d, this.data.appointments());
  });

  protected proSummary = computed(() => {
    if (this.wizard.professionalId() === null && this.wizard.step() >= 1) {
      return this.transloco.translate('booking.anyProfessional');
    }
    return this.effectivePro()?.name ?? '';
  });

  protected canNext = computed(() => {
    const step = this.wizard.step();
    if (step === 0) return this.wizard.serviceId() != null;
    if (step === 1) return true;
    if (step === 2) return this.wizard.date() != null && this.wizard.time() != null;
    if (step === 3) {
      const c = this.wizard.contact();
      return !!c.name && /.+@.+\..+/.test(c.email) && !!c.phone;
    }
    return true;
  });

  constructor() {
    usePageTitle('booking.title');
    // Deep-link: /agendar?servico=<slug> preselects the service and skips to step 1.
    const slug = this.route.snapshot.queryParamMap.get('servico');
    if (slug) {
      const svc = serviceBySlug(this.data.services(), slug);
      if (svc && svc.id !== this.wizard.serviceId()) {
        this.wizard.setService(svc.id);
        this.wizard.setStep(1);
      }
    }
  }

  price(value: number) {
    return formatCurrency(value, this.transloco.getActiveLang());
  }
  dateLabel() {
    const d = this.wizard.date();
    return d ? formatDate(d, this.transloco.getActiveLang()) : '';
  }

  handleConfirm() {
    const s = this.service();
    const p = this.effectivePro();
    const d = this.wizard.date();
    const time = this.wizard.time();
    if (!s || !p || !d || !time) return;
    const c = this.wizard.contact();
    const client = this.data.addClient({ name: c.name, email: c.email, phone: c.phone, notes: c.notes });
    const [h, m] = time.split(':').map(Number);
    const dt = new Date(d);
    dt.setHours(h, m, 0, 0);
    this.data.createAppointment({
      serviceId: s.id,
      professionalId: p.id,
      clientId: client.id,
      datetime: dt.toISOString(),
      duration: s.duration,
      price: s.price,
      status: 'pendente',
      notes: c.notes,
    });
    this.ui.notifySuccess(this.transloco.translate('booking.created'));
    this.wizard.next();
  }

  bookAnother() {
    this.wizard.reset();
    this.router.navigate(['/agendar']);
  }
}
