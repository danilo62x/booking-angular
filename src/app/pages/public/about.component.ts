import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { BookingDataService } from '../../core/services/booking-data.service';
import { serviceImage } from '../../data/mock';
import { IconComponent } from '../../components/ui/icon-base.component';
import { ProfessionalCardComponent } from '../../components/bk/professional-card.component';

const VALUES = ['value1', 'value2', 'value3'] as const;
const VALUE_ICONS: Record<string, string> = { value1: 'star', value2: 'zap', value3: 'shield-check' };

@Component({
  selector: 'app-about-page',
  standalone: true,
  imports: [TranslocoModule, IconComponent, ProfessionalCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *transloco="let t">
      <!-- Hero -->
      <section class="relative overflow-hidden border-b border-themed">
        <div class="absolute inset-0 -z-10">
          <img [src]="heroImg" alt="" class="h-full w-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-b from-gray-950/70 to-gray-950/80"></div>
        </div>
        <div class="mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <h1 class="text-3xl font-bold text-white sm:text-4xl">{{ t('about.title') }}</h1>
          <p class="mx-auto mt-3 max-w-xl text-gray-200">{{ t('about.subtitle') }}</p>
        </div>
      </section>

      <!-- Mission -->
      <section class="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <h2 class="text-2xl font-bold text-heading">{{ t('about.missionTitle') }}</h2>
        <p class="mt-4 text-muted">{{ t('about.missionText') }}</p>
      </section>

      <!-- Stats -->
      <section class="surface-card border-y border-themed">
        <div class="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:px-8">
          @for (s of stats(); track s.key) {
            <div class="text-center">
              <p class="text-3xl font-bold text-brand-600 dark:text-brand-400">{{ s.value }}</p>
              <p class="mt-1 text-sm text-muted">{{ t('about.' + s.key) }}</p>
            </div>
          }
        </div>
      </section>

      <!-- Values -->
      <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 class="text-center text-2xl font-bold text-heading">{{ t('about.valuesTitle') }}</h2>
        <div class="mt-10 grid gap-6 md:grid-cols-3">
          @for (v of values; track v) {
            <div class="rounded-2xl border border-themed p-6 text-center">
              <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                <app-icon [name]="valueIcons[v]" [size]="26" />
              </span>
              <h3 class="mt-4 font-semibold text-heading">{{ t('about.' + v + 'Title') }}</h3>
              <p class="mt-2 text-sm text-muted">{{ t('about.' + v + 'Text') }}</p>
            </div>
          }
        </div>
      </section>

      <!-- Team -->
      <section class="surface-card border-y border-themed">
        <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div class="text-center">
            <h2 class="text-2xl font-bold text-heading">{{ t('about.teamTitle') }}</h2>
            <p class="mt-2 text-muted">{{ t('about.teamSubtitle') }}</p>
          </div>
          <div class="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            @for (p of professionals(); track p.id) {
              <app-professional-card [professional]="p" />
            }
          </div>
        </div>
      </section>
    </div>
  `,
})
export class AboutPageComponent {
  private data = inject(BookingDataService);

  readonly values = VALUES;
  readonly valueIcons = VALUE_ICONS;
  readonly heroImg = serviceImage('about-hero', 1600, 700);

  protected professionals = computed(() => this.data.professionals().filter((p) => p.active));
  protected stats = computed(() => [
    { value: '10+', key: 'statsYears' },
    { value: '12k+', key: 'statsBookings' },
    { value: `${this.professionals().length}`, key: 'statsPros' },
    { value: '4.9', key: 'statsRating' },
  ]);

  constructor() {
    usePageTitle('about.title');
  }
}
