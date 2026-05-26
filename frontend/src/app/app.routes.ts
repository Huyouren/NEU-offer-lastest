import { Routes } from '@angular/router';
import { adminGuard, authGuard, companyGuard } from './guards/auth.guard';
import { AlumniManagePage } from './pages/alumni-manage.page';
import { AlumniPage } from './pages/alumni.page';
import { DashboardPage } from './pages/dashboard.page';
import { JobDetailPage } from './pages/job-detail.page';
import { JobFormPage } from './pages/job-form.page';
import { JobsPage } from './pages/jobs.page';
import { LoginPage } from './pages/login.page';
import { MyWorkPage } from './pages/my-work.page';
import { PostDetailPage } from './pages/post-detail.page';
import { PostsPage } from './pages/posts.page';
import { RegisterPage } from './pages/register.page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', component: DashboardPage, canActivate: [authGuard] },
  { path: 'login', component: LoginPage },
  { path: 'register', component: RegisterPage },
  { path: 'jobs', component: JobsPage },
  { path: 'jobs/new', component: JobFormPage, canActivate: [companyGuard] },
  { path: 'jobs/:id', component: JobDetailPage },
  { path: 'jobs/:id/edit', component: JobFormPage, canActivate: [companyGuard] },
  { path: 'my-work', component: MyWorkPage, canActivate: [authGuard] },
  { path: 'posts', component: PostsPage },
  { path: 'posts/:id', component: PostDetailPage },
  { path: 'alumni', component: AlumniPage },
  { path: 'alumni/manage', component: AlumniManagePage, canActivate: [adminGuard] },
  { path: '**', redirectTo: 'dashboard' },
];
