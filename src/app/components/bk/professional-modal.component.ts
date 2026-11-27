import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { BookingDataService } from '../../core/services/booking-data.service';
import { UiService } from '../../core/services/ui.service';
import type { Professional, WorkSchedule } from '../../data/types';
import { ModalComponent } from '../ui/modal.component';

const SPECIALTIES = ['hairstylist', 'barber', 'colorist', 'esthetician', 'manicurist', 'therapist'];
// Weekday order Mon..Sun for the schedule editor.
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
const EMPTY_SCHEDULE: WorkSchedule = { 0: null, 1: [9, 18], 2: [9, 18], 3: [9, 18], 4: [9, 18], 5: [9, 18], 6: null };

@Component({
  selector: 'app-professional-modal',
  standalone: true,
  imports: [FormsModule, TranslocoModule, ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      *transloco="let t"
      [open]="open"
      [title]="professional ? t('professionals.editTitle') : t('professionals.newTitle')"
      size="lg"
      [hasFooter]="true"
      (closed)="close.emit()"
    >
      <div class="space-y-5">
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('professionals.fields.name') }}</label>
            <input [ngModel]="name()" (ngModelChange)="name.set($event)" [class]="fieldCls" />
          </div>
          <div>
            <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('professionals.fields.specialty') }}</label>
            <select [ngModel]="specialty()" (ngModelChange)="specialty.set($event)" [class]="fieldCls">
              @for (s of specialties; track s) {
                <option [value]="s">{{ t('specialties.' + s) }}</option>
              }
            </select>
          </div>
        </div>

        <div>
          <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('professionals.fields.bio') }}</label>
          <textarea [ngModel]="bio()" (ngModelChange)="bio.set($event)" rows="2" class="w-full rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body focus-ring"></textarea>
        </div>

        <div>
          <label class="mb-2 block text-sm font-medium text-heading">{{ t('professionals.fields.services') }}</label>
          <div class="flex flex-wrap gap-2">
            @for (s of data.services(); track s.id) {
              <button
                type="button"
                (click)="toggleService(s.id)"
                [class]="
                  'rounded-lg border px-3 py-1.5 text-xs font-medium transition ' +
                  (serviceIds().includes(s.id)
                    ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                    : 'border-themed text-body hover:border-brand-300')
                "
              >{{ s.name }}</button>
            }
          </div>
        </div>

        <div>
          <label class="mb-1 block text-sm font-medium text-heading">{{ t('professionals.fields.schedule') }}</label>
          <p class="mb-3 text-xs text-muted">{{ t('professionals.scheduleHint') }}</p>
          <div class="space-y-2">
            @for (day of weekOrder; track day) {
              @let w = schedule()[day];
              <div class="flex items-center gap-3">
                <span class="w-10 text-sm font-medium text-body">{{ weekdays()[day] }}</span>
                @if (w) {
                  <div class="flex items-center gap-2">
                    <select [ngModel]="w[0]" (ngModelChange)="setDay(day, 0, +$event)" class="h-9 rounded-lg border border-themed bg-transparent px-2 text-sm text-body focus-ring">
                      @for (h of startHours; track h) { <option [value]="h">{{ pad(h) }}:00</option> }
                    </select>
                    <span class="text-muted">—</span>
                    <select [ngModel]="w[1]" (ngModelChange)="setDay(day, 1, +$event)" class="h-9 rounded-lg border border-themed bg-transparent px-2 text-sm text-body focus-ring">
                      @for (h of endHours; track h) { <option [value]="h">{{ pad(h) }}:00</option> }
                    </select>
                  </div>
                } @else {
                  <span class="text-sm text-muted">{{ t('professionals.dayOff') }}</span>
                }
                <button
                  type="button"
                  (click)="toggleDayOff(day)"
                  class="ml-auto rounded-md border border-themed px-2.5 py-1 text-xs font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800"
                >{{ w ? t('professionals.dayOff') : t('common.active') }}</button>
              </div>
            }
          </div>
        </div>

        <label class="flex cursor-pointer items-center gap-2 text-sm text-body">
          <input type="checkbox" [ngModel]="active()" (ngModelChange)="active.set($event)" class="h-4 w-4 rounded border-themed accent-brand-500" />
          {{ t('professionals.fields.active') }}
        </label>
      </div>

      <ng-container modalFooter>
        <button type="button" (click)="close.emit()" class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">
          {{ t('common.cancel') }}
        </button>
        <button type="button" (click)="submit()" [disabled]="!name().trim()" class="rounded-lg bg-brand-500 px-5 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-40">
          {{ t('common.save') }}
        </button>
      </ng-container>
    </app-modal>
  `,
})
export class ProfessionalModalComponent implements OnChanges {
  protected data = inject(BookingDataService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  @Input() open = false;
  @Input() professional: Professional | null = null;
  @Output() close = new EventEmitter<void>();

  readonly specialties = SPECIALTIES;
  readonly weekOrder = WEEK_ORDER;
  readonly startHours = Array.from({ length: 15 }, (_, i) => i + 6);
  readonly endHours = Array.from({ length: 15 }, (_, i) => i + 8);
  protected readonly fieldCls = 'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body focus-ring';

  name = signal('');
  specialty = signal('hairstylist');
  bio = signal('');
  active = signal(true);
  serviceIds = signal<number[]>([]);
  schedule = signal<WorkSchedule>({ ...EMPTY_SCHEDULE });

  protected weekdays = computed(
    () => (this.transloco.translateObject('calendar.weekdays') as string[]) ?? []
  );

  ngOnChanges() {
    if (!this.open) return;
    const p = this.professional;
    if (p) {
      this.name.set(p.name);
      this.specialty.set(p.specialty);
      this.bio.set(p.bio);
      this.active.set(p.active);
      this.serviceIds.set([...p.serviceIds]);
      this.schedule.set({ ...p.schedule });
    } else {
      this.name.set('');
      this.specialty.set('hairstylist');
      this.bio.set('');
      this.active.set(true);
      this.serviceIds.set([]);
      this.schedule.set({ ...EMPTY_SCHEDULE });
    }
  }

  pad(n: number) {
    return String(n).padStart(2, '0');
  }

  toggleService(id: number) {
    this.serviceIds.update((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  }

  setDay(day: number, field: 0 | 1, value: number) {
    this.schedule.update((cur) => {
      const w = cur[day] ?? [9, 18];
      const next: [number, number] = field === 0 ? [value, w[1]] : [w[0], value];
      return { ...cur, [day]: next };
    });
  }

  toggleDayOff(day: number) {
    this.schedule.update((cur) => ({ ...cur, [day]: cur[day] ? null : [9, 18] }));
  }

  submit() {
    if (!this.name().trim()) return;
    const payload = {
      name: this.name(),
      avatar: this.professional?.avatar ?? `https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&h=120&fit=crop&q=70&auto=format`,
      specialty: this.specialty(),
      bio: this.bio(),
      rating: this.professional?.rating ?? 5.0,
      serviceIds: this.serviceIds(),
      schedule: this.schedule(),
      active: this.active(),
    };
    if (this.professional) {
      this.data.updateProfessional(this.professional.id, payload);
      this.ui.notifySuccess(this.transloco.translate('professionals.updated'));
    } else {
      this.data.addProfessional(payload);
      this.ui.notifySuccess(this.transloco.translate('professionals.created'));
    }
    this.close.emit();
  }
}
