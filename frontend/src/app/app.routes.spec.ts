import '@angular/compiler';

import { routes } from './app.routes';
import { companyGuard, roleEntryGuard, studentToolsGuard } from './guards/auth.guard';

describe('routes', () => {
  it('registers premium growth feature routes', () => {
    const paths = routes.map((route) => route.path);

    expect(paths).toContain('student');
    expect(paths).toContain('resources');
    expect(paths).toContain('referrals');
  });

  it('keeps the admin dashboard out of the default student entry', () => {
    const defaultRoute = routes.find((route) => route.path === '');
    const dashboardRoute = routes.find((route) => route.path === 'dashboard');

    expect(defaultRoute?.redirectTo).toBe('student');
    expect(dashboardRoute?.canActivate?.length).toBeGreaterThan(0);
  });

  it('keeps student growth tools unavailable to company-only users', () => {
    const aiAssistantRoute = routes.find((route) => route.path === 'ai-assistant');
    const referralsRoute = routes.find((route) => route.path === 'referrals');

    expect(aiAssistantRoute?.canActivate).toContain(studentToolsGuard);
    expect(referralsRoute?.canActivate).toContain(studentToolsGuard);
  });

  it('registers a protected company console route', () => {
    const companyRoute = routes.find((route) => route.path === 'company');

    expect(companyRoute).toBeDefined();
    expect(companyRoute?.canActivate).toContain(companyGuard);
  });

  it('routes the legacy public jobs entry through the role landing guard', () => {
    const jobsRoute = routes.find((route) => route.path === 'jobs');

    expect(jobsRoute?.canActivate).toContain(roleEntryGuard);
  });
});
