import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Application, Job } from '../models/job.model';
import { AuthService } from '../services/auth.service';
import { JobsService } from '../services/jobs.service';

@Component({
  selector: 'app-my-work-page',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="page-head">
      <div>
        <h1 class="page-title">我的工作台</h1>
        <p class="page-subtitle">学生查看投递，企业查看发布岗位和申请状态。</p>
      </div>
    </section>

    @if (auth.hasRole('student')) {
      <section class="card">
        <h2>我的投递</h2>
        @for (application of applications; track application.id) {
          <div class="work-row">
            <div>
              <strong>{{ application.job?.title }}</strong>
              <p class="muted">{{ application.job?.company_name }} · {{ application.created_at }}</p>
            </div>
            <span class="badge">{{ application.status }}</span>
          </div>
        } @empty {
          <p class="muted">暂无投递记录</p>
        }
      </section>
    } @else {
      <section class="grid grid-2">
        <div class="card">
          <h2>我发布的岗位</h2>
          @for (job of jobs; track job.id) {
            <button class="work-row selectable" type="button" (click)="loadApplications(job)">
              <span>
                <strong>{{ job.title }}</strong>
                <p class="muted">{{ job.status }} · {{ job.application_count || 0 }} 次投递</p>
              </span>
              <a class="btn btn-ghost" [routerLink]="['/jobs', job.id, 'edit']" (click)="$event.stopPropagation()">编辑</a>
            </button>
          } @empty {
            <p class="muted">暂无发布岗位</p>
          }
        </div>
        <div class="card">
          <h2>{{ selectedJob ? selectedJob.title + ' 的申请' : '选择岗位查看申请' }}</h2>
          @for (application of applications; track application.id) {
            <div class="work-row">
              <div>
                <strong>{{ application.applicant?.username }}</strong>
                <p class="muted">{{ application.cover_letter || '暂无求职信' }}</p>
              </div>
              <select class="control short" [(ngModel)]="application.status" (ngModelChange)="updateStatus(application.id, $event)">
                <option value="submitted">已提交</option>
                <option value="viewed">已查看</option>
                <option value="interview">面试中</option>
                <option value="accepted">已录用</option>
                <option value="rejected">已拒绝</option>
              </select>
            </div>
          } @empty {
            <p class="muted">暂无申请数据</p>
          }
        </div>
      </section>
    }
  `,
  styles: `
    .work-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; width: 100%; padding: 12px 0; border: 0; border-bottom: 1px solid var(--line); background: transparent; text-align: left; }
    .work-row p { margin: 4px 0 0; }
    .selectable { cursor: pointer; }
    .short { width: 140px; }
  `,
})
export class MyWorkPage implements OnInit {
  jobs: Job[] = [];
  applications: Application[] = [];
  selectedJob: Job | null = null;

  constructor(
    readonly auth: AuthService,
    private readonly jobsService: JobsService,
  ) {}

  ngOnInit(): void {
    if (this.auth.hasRole('student')) {
      this.jobsService.myApplications().subscribe((response) => (this.applications = response.data.applications));
    } else {
      this.jobsService.mine().subscribe((response) => (this.jobs = response.data.jobs));
    }
  }

  loadApplications(job: Job): void {
    this.selectedJob = job;
    this.jobsService.applications(job.id).subscribe((response) => (this.applications = response.data.applications));
  }

  updateStatus(applicationId: number, status: string): void {
    this.jobsService.updateApplicationStatus(applicationId, status).subscribe();
  }
}
