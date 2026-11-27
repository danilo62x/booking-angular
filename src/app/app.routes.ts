import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // Auth (blank layout) — matched before the layout shells
  { path: 'login', loadComponent: () => import('./pages/public/login.component').then((m) => m.LoginPageComponent) },
  { path: 'registro', loadComponent: () => import('./pages/public/register.component').then((m) => m.RegisterPageComponent) },
  { path: 'esqueci-senha', loadComponent: () => import('./pages/public/forgot-password.component').then((m) => m.ForgotPasswordPageComponent) },

  // App (guarded, sidebar layout)
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () => import('./components/layout/app-layout.component').then((m) => m.AppLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/app/dashboard.component').then((m) => m.DashboardPageComponent) },
      { path: 'agenda', loadComponent: () => import('./pages/app/agenda.component').then((m) => m.AgendaPageComponent) },
      { path: 'servicos', loadComponent: () => import('./pages/app/services-admin.component').then((m) => m.ServicesAdminPageComponent) },
      { path: 'profissionais', loadComponent: () => import('./pages/app/professionals.component').then((m) => m.ProfessionalsPageComponent) },
      { path: 'clientes', loadComponent: () => import('./pages/app/clients.component').then((m) => m.ClientsPageComponent) },
      { path: 'configuracoes', loadComponent: () => import('./pages/app/settings.component').then((m) => m.SettingsPageComponent) },
    ],
  },

  // Public site (navbar + footer)
  {
    path: '',
    loadComponent: () => import('./components/layout/public-layout.component').then((m) => m.PublicLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/public/home.component').then((m) => m.HomePageComponent) },
      { path: 'servicos', loadComponent: () => import('./pages/public/services.component').then((m) => m.ServicesPageComponent) },
      { path: 'agendar', loadComponent: () => import('./pages/public/booking.component').then((m) => m.BookingPageComponent) },
      { path: 'meus-agendamentos', loadComponent: () => import('./pages/public/my-bookings.component').then((m) => m.MyBookingsPageComponent) },
      { path: 'sobre', loadComponent: () => import('./pages/public/about.component').then((m) => m.AboutPageComponent) },
      { path: 'contato', loadComponent: () => import('./pages/public/contact.component').then((m) => m.ContactPageComponent) },
    ],
  },

  // 404
  { path: '**', loadComponent: () => import('./pages/app/not-found.component').then((m) => m.NotFoundPageComponent) },
];
