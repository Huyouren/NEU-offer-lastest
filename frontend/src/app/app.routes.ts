import { Routes } from '@angular/router';
import { adminGuard, authGuard, companyGuard, roleEntryGuard, studentGuard, studentToolsGuard } from './guards/auth.guard';
import { AlumniManagePage } from './pages/alumni-manage.page';
import { AlumniPage } from './pages/alumni.page';
import { AiAssistantPage } from './pages/ai-assistant.page';
import { JobDetailPage } from './pages/job-detail.page';
import { JobFormPage } from './pages/job-form.page';
import { JobsPage } from './pages/jobs.page';
import { LoginPage } from './pages/login.page';
import { MyFavoritesPage } from './pages/my-favorites.page';
import { MyResumePage } from './pages/my-resume.page';
import { MyWorkPage } from './pages/my-work.page';
import { PostDetailPage } from './pages/post-detail.page';
import { PostsPage } from './pages/posts.page';
import { ReferralsPage } from './pages/referrals.page';
import { ResourcesPage } from './pages/resources.page';
import { StudentHomePage } from './pages/student-home.page';
import { StudentSettingsPage } from './pages/student-settings.page';
import { RegisterPage } from './pages/register.page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'student' },
  { path: 'student', component: StudentHomePage, canActivate: [studentGuard] },
  { path: 'student/jobs', component: StudentHomePage, canActivate: [studentGuard] },
  { path: 'student/assistant', component: StudentHomePage, canActivate: [studentGuard] },
  { path: 'student/resources', component: StudentHomePage, canActivate: [studentGuard] },
  { path: 'student/referrals', component: StudentHomePage, canActivate: [studentGuard] },
  { path: 'student/community', component: StudentHomePage, canActivate: [studentGuard] },
  { path: 'student/growth', component: StudentHomePage, canActivate: [studentGuard] },
  { path: 'student/profile', component: StudentHomePage, canActivate: [studentGuard] },
  { path: 'student/settings', component: StudentHomePage, canActivate: [studentGuard] },
  { path: 'student/applications', component: StudentHomePage, canActivate: [studentGuard] },
  { path: 'student/resume', component: StudentHomePage, canActivate: [studentGuard] },
  {
    path: 'company',
    loadComponent: () => import('./pages/company-console.page').then((m) => m.CompanyConsolePage),
    canActivate: [companyGuard],
  },
  {
    path: 'company/:view',
    loadComponent: () => import('./pages/company-console.page').then((m) => m.CompanyConsolePage),
    canActivate: [companyGuard],
  },
  {
    path: 'admin',
    loadComponent: () => import('./pages/admin-console.page').then((m) => m.AdminConsolePage),
    canActivate: [adminGuard],
  },
  {
    path: 'admin/:view',
    loadComponent: () => import('./pages/admin-console.page').then((m) => m.AdminConsolePage),
    canActivate: [adminGuard],
  },
  { path: 'dashboard', pathMatch: 'full', redirectTo: 'admin' },
  { path: 'login', component: LoginPage },
  { path: 'register', component: RegisterPage },
  { path: 'jobs', component: JobsPage, canActivate: [roleEntryGuard] },
  { path: 'ai-assistant', component: AiAssistantPage, canActivate: [studentToolsGuard] },
  { path: 'resources', component: ResourcesPage, canActivate: [authGuard] },
  { path: 'referrals', component: ReferralsPage, canActivate: [studentToolsGuard] },
  { path: 'jobs/new', component: JobFormPage, canActivate: [companyGuard] },
  { path: 'jobs/:id', component: JobDetailPage },
  { path: 'jobs/:id/edit', component: JobFormPage, canActivate: [companyGuard] },
  { path: 'my-work', component: MyWorkPage, canActivate: [studentGuard] },
  { path: 'my-favorites', component: MyFavoritesPage, canActivate: [studentGuard] },
  { path: 'my-resume', component: MyResumePage, canActivate: [studentGuard] },
  { path: 'settings', component: StudentSettingsPage, canActivate: [studentGuard] },
  { path: 'posts', component: PostsPage },
  { path: 'posts/:id', component: PostDetailPage },
  { path: 'alumni', component: AlumniPage },
  { path: 'alumni/manage', component: AlumniManagePage, canActivate: [adminGuard] },
  { path: '**', redirectTo: 'student' },
];
