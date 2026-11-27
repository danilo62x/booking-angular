import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { EmptyStateComponent } from '../ui/empty-state.component';
import type { Slot } from '../../data/query';

@Component({
  selector: 'app-time-slot-picker',
  standalone: true,
  imports: [TranslocoModule, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      @if (slotsSig().length === 0) {
        <app-empty-state icon="clock" [title]="t('booking.noSlots')" [description]="t('booking.noSlotsDesc')" />
      } @else if (availableCount() === 0) {
        <app-empty-state icon="clock" [title]="t('booking.fullDay')" [description]="t('booking.fullDayDesc')" />
      } @else {
        <div class="grid grid-cols-3 gap-2 sm:grid-cols-4">
          @for (slot of slotsSig(); track slot.label) {
            <button
              type="button"
              [disabled]="!slot.available"
              (click)="onSelect.emit(slot.label)"
              [class]="
                'h-10 rounded-lg border text-sm font-medium transition ' +
                (value === slot.label
                  ? 'border-brand-500 bg-brand-500 text-white'
                  : slot.available
                    ? 'border-themed text-body hover:border-brand-300 hover:text-brand-600'
                    : 'cursor-not-allowed border-transparent text-gray-300 line-through dark:text-gray-700')
              "
            >{{ slot.label }}</button>
          }
        </div>
      }
    </ng-container>
  `,
})
export class TimeSlotPickerComponent {
  protected slotsSig = signal<Slot[]>([]);
  @Input({ required: true }) set slots(v: Slot[]) {
    this.slotsSig.set(v ?? []);
  }
  @Input() value: string | null = null;
  @Output() onSelect = new EventEmitter<string>();

  protected availableCount = computed(() => this.slotsSig().filter((s) => s.available).length);
}
