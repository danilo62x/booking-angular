import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { IconComponent } from '../ui/icon-base.component';
import { ymd } from '../../data/query';

/** Custom month calendar (no external lib). Reused by the booking wizard and
 *  the admin agenda. Weekday labels come from i18n `calendar.weekdays`. */
@Component({
  selector: 'app-calendar-grid',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *transloco="let t">
      <div class="mb-3 flex items-center justify-between">
        <h4 class="text-sm font-semibold text-heading">{{ monthLabel() }}</h4>
        <div class="flex gap-1">
          <button
            type="button"
            (click)="prevMonth()"
            class="flex h-8 w-8 items-center justify-center rounded-lg border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800"
            [attr.aria-label]="t('calendar.prevMonth')"
          >
            <app-icon name="chevron-left" [size]="16" />
          </button>
          <button
            type="button"
            (click)="nextMonth()"
            class="flex h-8 w-8 items-center justify-center rounded-lg border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800"
            [attr.aria-label]="t('calendar.nextMonth')"
          >
            <app-icon name="chevron-right" [size]="16" />
          </button>
        </div>
      </div>

      <div class="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted">
        @for (w of weekdays(); track w) {
          <div class="py-1">{{ w }}</div>
        }
      </div>

      <div class="mt-1 grid grid-cols-7 gap-1">
        @for (cell of cells(); track $index) {
          @if (cell === null) {
            <div></div>
          } @else {
            @let key = dayKey(cell);
            @let isPast = minToday && key < todayKey;
            @let active = value === key;
            @let badge = dayBadge ? dayBadge(key) : undefined;
            <button
              type="button"
              [disabled]="isPast"
              (click)="onSelect.emit(key)"
              [class]="
                'relative flex aspect-square flex-col items-center justify-center rounded-lg border text-sm transition ' +
                (active
                  ? 'border-brand-500 bg-brand-500 text-white'
                  : isPast
                    ? 'cursor-not-allowed border-transparent text-gray-300 dark:text-gray-700'
                    : 'border-transparent hover:border-brand-300 ' + (key === todayKey ? 'font-bold text-brand-600 dark:text-brand-400' : 'text-body'))
              "
            >
              <span>{{ cell }}</span>
              @if (badge != null && badge > 0) {
                <span [class]="'absolute bottom-1 h-1.5 w-1.5 rounded-full ' + (active ? 'bg-white' : 'bg-brand-500')"></span>
              }
            </button>
          }
        }
      </div>
    </div>
  `,
})
export class CalendarGridComponent {
  private transloco = inject(TranslocoService);

  /** currently selected day (YYYY-MM-DD) */
  @Input() value: string | null = null;
  /** disable days before today */
  @Input() minToday = false;
  /** optional per-day decorator (e.g. dot when appointments exist) */
  @Input() dayBadge?: (dayKey: string) => number | undefined;
  @Output() onSelect = new EventEmitter<string>();

  protected readonly todayKey = ymd(new Date());
  private cursor = signal<Date>((() => {
    const base = this.value ? new Date(this.value) : new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  })());

  protected weekdays = computed(
    () => (this.transloco.translateObject('calendar.weekdays') as string[]) ?? []
  );

  protected monthLabel = computed(() =>
    this.cursor().toLocaleDateString(this.transloco.getActiveLang(), { month: 'long', year: 'numeric' })
  );

  protected cells = computed<(number | null)[]>(() => {
    const c = this.cursor();
    const year = c.getFullYear();
    const month = c.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return [
      ...Array(firstDay).fill(null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
  });

  protected dayKey(d: number): string {
    const c = this.cursor();
    return ymd(new Date(c.getFullYear(), c.getMonth(), d));
  }

  prevMonth() {
    const c = this.cursor();
    this.cursor.set(new Date(c.getFullYear(), c.getMonth() - 1, 1));
  }
  nextMonth() {
    const c = this.cursor();
    this.cursor.set(new Date(c.getFullYear(), c.getMonth() + 1, 1));
  }
}
