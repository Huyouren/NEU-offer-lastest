import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { companyGuard, roleEntryGuard } from './auth.guard';

describe('companyGuard', () => {
  function runGuard(guard: typeof companyGuard, user: { role: string } | null): true | string {
    const router = {
      createUrlTree: (commands: string[]) => commands.join(''),
    } as unknown as Router;
    const auth = {
      isLoggedIn: () => Boolean(user),
      hasRole: (...roles: string[]) => Boolean(user && roles.includes(user.role)),
    } as unknown as AuthService;

    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: router },
        { provide: AuthService, useValue: auth },
      ],
    });

    return TestBed.runInInjectionContext(() => guard({} as never, {} as never)) as true | string;
  }

  it('allows company users into the enterprise console', () => {
    expect(runGuard(companyGuard, { role: 'company' })).toBe(true);
  });

  it('redirects student users to the student console instead of the public jobs page', () => {
    expect(runGuard(companyGuard, { role: 'student' })).toBe('/student');
  });

  it('redirects signed-out visitors to login before the enterprise console', () => {
    expect(runGuard(companyGuard, null)).toBe('/login');
  });

  it('routes logged-in company users away from legacy public entries into the enterprise console', () => {
    expect(runGuard(roleEntryGuard, { role: 'company' })).toBe('/company');
  });

  it('routes logged-in students away from legacy public entries into the student console', () => {
    expect(runGuard(roleEntryGuard, { role: 'student' })).toBe('/student');
  });

  it('keeps legacy public entries visible for signed-out visitors', () => {
    expect(runGuard(roleEntryGuard, null)).toBe(true);
  });
});
