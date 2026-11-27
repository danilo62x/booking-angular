import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { UiService } from '../../core/services/ui.service';
import { IconComponent } from '../../components/ui/icon-base.component';
import { AuthShellComponent } from '../../components/layout/auth-shell.component';

@Component({
  selector: 'app-forgot-password-page',
  standalone: true,
  imports: [FormsModule, RouterLink, TranslocoModule, IconComponent, AuthShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-shell *transloco="let t" [title]="t('auth.forgotTitle')" [subtitle]="t('auth.forgotSubtitle')" [hasFooter]="true">
      @if (sent()) {
        <div class="flex flex-col items-center py-4 text-center">
          <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-success-50 text-success-500 dark:bg-success-500/15">
            <app-icon name="check-circle" [size]="28" />
          </span>
          <p class="mt-4 text-sm text-body">{{ t('auth.resetSent') }}</p>
        </div>
      } @else {
        <form (ngSubmit)="submit()" class="space-y-5">
          <div>
            <label class="mb-2 block text-sm font-medium text-heading">{{ t('auth.email') }}</label>
            <div class="relative">
              <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><app-icon name="mail" [size]="18" /></span>
              <input
                type="email"
                required
                [ngModel]="email()"
                (ngModelChange)="email.set($event)"
                name="email"
                placeholder="seu@email.com"
                class="h-11 w-full rounded-lg border border-themed bg-gray-50 pl-10 pr-3 text-sm text-body outline-none focus:border-brand-300 focus-ring dark:bg-gray-900"
              />
            </div>
          </div>
          <button type="submit" class="flex h-11 w-full items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 focus-ring">
            {{ t('auth.sendLink') }}
          </button>
        </form>
      }

      <ng-container authFooter>
        <a routerLink="/login" class="font-medium text-brand-500 hover:text-brand-600">← {{ t('auth.backToLogin') }}</a>
      </ng-container>
    </app-auth-shell>
  `,
})
export class ForgotPasswordPageComponent {
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  email = signal('');
  sent = signal(false);

  constructor() {
    usePageTitle('auth.forgotTitle');
  }

  submit() {
    this.sent.set(true);
    this.ui.notifySuccess(this.transloco.translate('auth.resetSent'));
  }
}
