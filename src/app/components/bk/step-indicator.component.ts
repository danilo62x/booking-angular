import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { IconComponent } from '../ui/icon-base.component';

@Component({
  selector: 'app-step-indicator',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol *transloco="let t" class="flex w-full items-center">
      @for (labelKey of steps; track labelKey; let i = $index) {
        <li [class]="'flex items-center ' + (i < steps.length - 1 ? 'flex-1' : '')">
          <button
            type="button"
            [disabled]="!isClickable(i)"
            (click)="isClickable(i) && step.emit(i)"
            [class]="'flex items-center gap-2.5 ' + (isClickable(i) ? 'cursor-pointer' : 'cursor-default')"
          >
            <span
              [class]="
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition ' +
                (i < current
                  ? 'border-brand-500 bg-brand-500 text-white'
                  : i === current
                    ? 'border-brand-500 text-brand-600 dark:text-brand-400'
                    : 'border-themed text-muted')
              "
            >
              @if (i < current) {
                <app-icon name="check" [size]="16" [strokeWidth]="2.5" />
              } @else {
                {{ i + 1 }}
              }
            </span>
            <span
              [class]="
                'hidden text-sm font-medium sm:block ' +
                (i === current ? 'text-heading' : i < current ? 'text-body' : 'text-muted')
              "
            >{{ t(labelKey) }}</span>
          </button>
          @if (i < steps.length - 1) {
            <span [class]="'mx-3 h-px flex-1 ' + (i < current ? 'bg-brand-500' : 'bg-[color:var(--tx-border)]')"></span>
          }
        </li>
      }
    </ol>
  `,
})
export class StepIndicatorComponent {
  @Input() steps: string[] = [];
  @Input() current = 0;
  /** when true, completed steps are clickable */
  @Input() navigable = true;
  @Output() step = new EventEmitter<number>();

  isClickable(i: number) {
    return this.navigable && i < this.current;
  }
}
