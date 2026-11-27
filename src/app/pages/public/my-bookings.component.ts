import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { BookingDataService } from '../../core/services/booking-data.service';
import { BookingService } from '../../core/services/booking.service';
import { UiService } from '../../core/services/ui.service';
import { pastAppointments, upcomingAppointments } from '../../data/query';
import { IconComponent } from '../../components/ui/icon-base.component';
import { EmptyStateComponent } from '../../components/ui/empty-state.component';
import { AppointmentCardComponent } from '../../components/bk/appointment-card.component';

@Component({
  selector: 'app-my-bookings-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent, EmptyStateComponent, AppointmentCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *transloco="let t" class="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="text-2xl font-bold text-heading sm:text-3xl">{{ t('myBookings.title') }}</h1>
          <p class="mt-2 text-muted">{{ t('myBookings.subtitle') }}</p>
        </div>
        <a routerLink="/agendar" class="flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600">
          <app-icon name="plus" [size]="16" /> {{ t('myBookings.bookNow') }}
        </a>
      </div>

      <div class="mt-8 flex gap-1 border-b border-themed">
        @for (key of tabs; track key) {
          <button
            type="button"
            (click)="tab.set(key)"
            [class]="
              '-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition ' +
              (tab() === key ? 'border-brand-500 text-brand-600 dark:text-brand-400' : 'border-transparent text-muted hover:text-body')
            "
          >{{ t('myBookings.' + key) }}</button>
        }
      </div>

      <div class="mt-6 space-y-4">
        @if (list().length === 0) {
          @if (tab() === 'upcoming') {
            <app-empty-state icon="calendar" [title]="t('myBookings.emptyUpcoming')" [description]="t('myBookings.emptyUpcomingDesc')">
              <a routerLink="/agendar" class="flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600">
                <app-icon name="plus" [size]="16" /> {{ t('myBookings.bookNow') }}
              </a>
            </app-empty-state>
          } @else {
            <app-empty-state icon="clock" [title]="t('myBookings.emptyPast')" />
          }
        } @else {
          @for (a of list(); track a.id) {
            <app-appointment-card [appointment]="a" [hasActions]="tab() === 'upcoming' && a.status !== 'cancelado'">
              @if (tab() === 'upcoming' && a.status !== 'cancelado') {
                <a
                  routerLink="/agendar"
                  [title]="t('myBookings.rescheduleHint')"
                  class="flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  <app-icon name="refresh-cw" [size]="15" /> {{ t('myBookings.reschedule') }}
                </a>
                <button
                  type="button"
                  (click)="cancel(a.id)"
                  class="flex h-9 items-center gap-1.5 rounded-lg border border-error-300 px-3 text-sm font-medium text-error-600 transition hover:bg-error-50 dark:hover:bg-error-500/10"
                >
                  <app-icon name="x" [size]="15" /> {{ t('myBookings.cancel') }}
                </button>
              }
            </app-appointment-card>
          }
        }
      </div>
    </div>
  `,
})
export class MyBookingsPageComponent {
  private data = inject(BookingDataService);
  private wizard = inject(BookingService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  readonly tabs = ['upcoming', 'past'] as const;
  tab = signal<'upcoming' | 'past'>('upcoming');

  // Demo: scope to the customer identified by the last booking email when set,
  // otherwise show every appointment so the screen is never empty.
  private myAppointments = computed(() => {
    const email = this.wizard.contact().email;
    const all = this.data.appointments();
    if (!email) return all;
    const myIds = new Set(this.data.clients().filter((c) => c.email === email).map((c) => c.id));
    const scoped = all.filter((a) => myIds.has(a.clientId));
    return scoped.length ? scoped : all;
  });

  private upcoming = computed(() => upcomingAppointments(this.myAppointments()));
  private past = computed(() => pastAppointments(this.myAppointments()));

  protected list = computed(() => (this.tab() === 'upcoming' ? this.upcoming() : this.past()));

  constructor() {
    usePageTitle('myBookings.title');
  }

  cancel(id: number) {
    this.data.setStatus(id, 'cancelado');
    this.ui.notifySuccess(this.transloco.translate('myBookings.canceled'));
  }
}
