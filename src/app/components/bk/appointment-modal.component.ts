import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { BookingDataService } from '../../core/services/booking-data.service';
import { UiService } from '../../core/services/ui.service';
import { professionalsForService, ymd } from '../../data/query';
import type { Appointment, AppointmentStatus } from '../../data/types';
import { ModalComponent } from '../ui/modal.component';

const STATUSES: AppointmentStatus[] = ['pendente', 'confirmado', 'concluido', 'cancelado'];

@Component({
  selector: 'app-appointment-modal',
  standalone: true,
  imports: [FormsModule, TranslocoModule, ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      *transloco="let t"
      [open]="open"
      [title]="appointment ? t('agenda.editTitle') : t('agenda.newTitle')"
      size="md"
      [hasFooter]="true"
      (closed)="close.emit()"
    >
      <div class="space-y-4">
        <div>
          <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('agenda.fields.service') }}</label>
          <select [ngModel]="serviceId()" (ngModelChange)="onServiceChange($event)" [class]="fieldCls">
            <option [ngValue]="''">{{ t('agenda.errors.service') }}</option>
            @for (s of data.services(); track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }
          </select>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('agenda.fields.professional') }}</label>
            <select [ngModel]="professionalId()" (ngModelChange)="professionalId.set($event)" [class]="fieldCls">
              <option [ngValue]="''">{{ t('agenda.errors.professional') }}</option>
              @for (p of eligiblePros(); track p.id) { <option [ngValue]="p.id">{{ p.name }}</option> }
            </select>
          </div>
          <div>
            <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('agenda.fields.client') }}</label>
            <select [ngModel]="clientId()" (ngModelChange)="clientId.set($event)" [class]="fieldCls">
              <option [ngValue]="''">{{ t('agenda.selectClient') }}</option>
              @for (c of data.clients(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
            </select>
          </div>
        </div>
        <div class="grid gap-4 sm:grid-cols-3">
          <div>
            <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('agenda.fields.date') }}</label>
            <input type="date" [ngModel]="date()" (ngModelChange)="date.set($event)" [class]="fieldCls" />
          </div>
          <div>
            <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('agenda.fields.time') }}</label>
            <input type="time" [ngModel]="time()" (ngModelChange)="time.set($event)" [class]="fieldCls" />
          </div>
          <div>
            <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('agenda.fields.status') }}</label>
            <select [ngModel]="status()" (ngModelChange)="status.set($event)" [class]="fieldCls">
              @for (s of statuses; track s) { <option [ngValue]="s">{{ t('appointmentStatuses.' + s) }}</option> }
            </select>
          </div>
        </div>
        <div>
          <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('agenda.fields.notes') }}</label>
          <textarea [ngModel]="notes()" (ngModelChange)="notes.set($event)" rows="2" class="w-full rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body focus-ring"></textarea>
        </div>
      </div>

      <ng-container modalFooter>
        <button type="button" (click)="close.emit()" class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">
          {{ t('common.cancel') }}
        </button>
        <button type="button" (click)="submit()" [disabled]="!valid()" class="rounded-lg bg-brand-500 px-5 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-40">
          {{ t('common.save') }}
        </button>
      </ng-container>
    </app-modal>
  `,
})
export class AppointmentModalComponent implements OnChanges {
  protected data = inject(BookingDataService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  @Input() open = false;
  /** existing appointment to edit, or null to create */
  @Input() appointment: Appointment | null = null;
  /** prefill date (YYYY-MM-DD) when creating from a calendar cell */
  @Input() defaultDate?: string;
  @Output() close = new EventEmitter<void>();

  readonly statuses = STATUSES;
  protected readonly fieldCls = 'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body focus-ring';

  serviceId = signal<number | ''>('');
  professionalId = signal<number | ''>('');
  clientId = signal<number | ''>('');
  date = signal('');
  time = signal('');
  status = signal<AppointmentStatus>('pendente');
  notes = signal('');

  protected eligiblePros = computed(() =>
    this.serviceId() ? professionalsForService(this.data.professionals(), Number(this.serviceId())) : this.data.professionals()
  );

  protected valid = computed(() => !!this.serviceId() && !!this.professionalId() && !!this.clientId() && !!this.time());

  ngOnChanges() {
    if (!this.open) return;
    const a = this.appointment;
    if (a) {
      const d = new Date(a.datetime);
      this.serviceId.set(a.serviceId);
      this.professionalId.set(a.professionalId);
      this.clientId.set(a.clientId);
      this.date.set(ymd(d));
      this.time.set(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
      this.status.set(a.status);
      this.notes.set(a.notes);
    } else {
      this.serviceId.set('');
      this.professionalId.set('');
      this.clientId.set('');
      this.date.set(this.defaultDate ?? ymd(new Date()));
      this.time.set('09:00');
      this.status.set('pendente');
      this.notes.set('');
    }
  }

  onServiceChange(value: number | '') {
    this.serviceId.set(value);
    this.professionalId.set('');
  }

  submit() {
    if (!this.valid()) return;
    const svc = this.data.services().find((s) => s.id === Number(this.serviceId()))!;
    const [h, mm] = this.time().split(':').map(Number);
    const dt = new Date(this.date());
    dt.setHours(h, mm, 0, 0);

    const payload = {
      serviceId: Number(this.serviceId()),
      professionalId: Number(this.professionalId()),
      clientId: Number(this.clientId()),
      datetime: dt.toISOString(),
      duration: svc.duration,
      price: svc.price,
      status: this.status(),
      notes: this.notes(),
    };

    if (this.appointment) {
      this.data.updateAppointment(this.appointment.id, payload);
      this.ui.notifySuccess(this.transloco.translate('agenda.updated'));
    } else {
      this.data.createAppointment(payload);
      this.ui.notifySuccess(this.transloco.translate('agenda.created'));
    }
    this.close.emit();
  }
}
