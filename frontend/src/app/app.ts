import { Component, OnDestroy } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, Subscription } from 'rxjs';

import { UserProfileOnboardingComponent } from './components/onboarding/user-profile-onboarding.component';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, UserProfileOnboardingComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnDestroy {
  showOnboarding = false;
  onboardingToast = '';
  private readonly profileCompletedKey = 'neuoffer_profile_completed';
  private onboardingDismissedForSession = false;
  private toastTimer = 0;
  private readonly routerEvents: Subscription;

  constructor(
    readonly auth: AuthService,
    private readonly router: Router,
  ) {
    this.routerEvents = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => this.refreshOnboardingState());

    queueMicrotask(() => this.refreshOnboardingState());
  }

  isAuthLanding(): boolean {
    return this.router.url.startsWith('/login');
  }

  isStudentConsole(): boolean {
    return this.router.url.startsWith('/student');
  }

  isCompanyConsole(): boolean {
    return this.router.url.startsWith('/company');
  }

  isAdminConsole(): boolean {
    return this.router.url.startsWith('/admin');
  }

  roleName(role: string): string {
    return { student: '学生', company: '企业', admin: '管理员' }[role] || role;
  }

  homeLink(): string {
    if (this.auth.hasRole('admin')) {
      return '/admin';
    }
    if (this.auth.hasRole('company')) {
      return '/company';
    }
    return '/student';
  }

  completeOnboarding(): void {
    this.showOnboarding = false;
    this.onboardingDismissedForSession = false;
    this.showProfileToast('已根据你的画像自动补充个人信息和简历基础资料。');
  }

  dismissOnboarding(): void {
    this.onboardingDismissedForSession = true;
    this.showOnboarding = false;
  }

  ngOnDestroy(): void {
    this.routerEvents.unsubscribe();
    window.clearTimeout(this.toastTimer);
  }

  private refreshOnboardingState(): void {
    this.showOnboarding = this.shouldShowOnboarding();
  }

  private shouldShowOnboarding(): boolean {
    return this.auth.hasRole('student')
      && this.isStudentOwnedRoute()
      && !this.hasCompletedProfile()
      && !this.onboardingDismissedForSession;
  }

  private hasCompletedProfile(): boolean {
    return localStorage.getItem(this.profileCompletedKey) === 'true';
  }

  private isStudentOwnedRoute(): boolean {
    const url = this.router.url;
    return url.startsWith('/student')
      || url.startsWith('/my-work')
      || url.startsWith('/my-favorites')
      || url.startsWith('/my-resume')
      || url.startsWith('/settings')
      || url.startsWith('/ai-assistant')
      || url.startsWith('/referrals');
  }

  private showProfileToast(message: string): void {
    this.onboardingToast = message;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.onboardingToast = '';
    }, 3600);
  }
}
