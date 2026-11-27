import { ChangeDetectionStrategy, Component, Input, computed, inject } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { BookingDataService } from '../../core/services/booking-data.service';
import { professionalById, serviceById } from '../../data/query';
import { formatDate, formatTime } from '../../lib/format';
import type { Appointment } from '../../data/types';
import { AvatarComponent } from '../ui/avatar.component';
import { IconComponent } from '../ui/icon-base.component';
import { StatusPillComponent } from './status-pill.component';

@Component({
  selector: 'app-appointment-card',
  standalone: true,
  imports: [TranslocoModule, AvatarComponent, IconComponent, StatusPillComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *transloco="let t" class="surface-card rounded-2xl border p-4">
      <div class="flex items-start gap-4">
        <div class="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
          <span class="text-[11px] font-medium uppercase">{{ monthShort() }}</span>
          <span class="text-lg font-bold leading-none">{{ dayNum() }}</span>
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex items-start justify-between gap-2">
            <p class="font-semibold text-heading">{{ service()?.name }}</p>
            <app-status-pill [status]="appointment.status" />
          </div>
          <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            <span class="inline-flex items-center gap-1.5">
              <app-icon name="clock" [size]="15" /> {{ dateLabel() }} · {{ timeLabel() }}
            </span>
          </div>
          @if (pro(); as p) {
            <div class="mt-3 flex items-center gap-2">
              <app-avatar [src]="p.avatar" [name]="p.name" size="xs" />
              <span class="text-sm text-body">{{ p.name }}</span>
            </div>
          }
        </div>
      </div>
      @if (hasActions) {
        <div class="mt-4 flex flex-wrap gap-2 border-t border-themed pt-3"><ng-content /></div>
      }
    </div>
  `,
})
export class AppointmentCardComponent {
  private data = inject(BookingDataService);
  private transloco = inject(TranslocoService);

  @Input({ required: true }) appointment!: Appointment;
  /** set true to render the projected action footer */
  @Input() hasActions = false;

  protected service = computed(() => serviceById(this.data.services(), this.appointment.serviceId));
  protected pro = computed(() => professionalById(this.data.professionals(), this.appointment.professionalId));

  private start() {
    return new Date(this.appointment.datetime);
  }
  protected monthShort() {
    return this.start().toLocaleDateString(this.transloco.getActiveLang(), { month: 'short' });
  }
  protected dayNum() {
    return this.start().getDate();
  }
  protected dateLabel() {
    return formatDate(this.appointment.datetime, this.transloco.getActiveLang());
  }
  protected timeLabel() {
    return formatTime(this.appointment.datetime, this.transloco.getActiveLang());
  }
}
