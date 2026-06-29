import { Injectable, signal } from '@angular/core';

export type MembershipPlan = 'free' | 'pro';

export interface MembershipState {
  membership: {
    plan: MembershipPlan;
    planName: '基础版' | '专业版';
    expireAt: string;
  };
  quota: {
    aiFilterTotal: number;
    aiFilterUsed: number;
    resumeDownloadTotal: number;
    resumeDownloadUsed: number;
    campusTalkTotal: number;
    campusTalkUsed: number;
  };
}

const STORAGE_KEY = 'neuoffer.company.membership.v1';

@Injectable({ providedIn: 'root' })
export class MembershipService {
  readonly state = signal<MembershipState>(this.getMembership());

  getMembership(): MembershipState {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        return this.normalizeState(JSON.parse(raw) as MembershipState);
      } catch {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    }
    return this.freeState();
  }

  mockWechatPay(): Promise<void> {
    // TODO: Replace with real WeChat Pay order polling when backend payment APIs are available.
    return new Promise((resolve) => window.setTimeout(resolve, 1000));
  }

  upgradeToPro(): MembershipState {
    const next = this.proState();
    this.persist(next);
    this.state.set(next);
    return next;
  }

  private persist(state: MembershipState): void {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  private normalizeState(state: MembershipState): MembershipState {
    if (state.membership?.plan === 'pro') {
      return {
        membership: {
          plan: 'pro',
          planName: '专业版',
          expireAt: state.membership.expireAt || this.expireDate(),
        },
        quota: {
          ...this.proState().quota,
          ...state.quota,
        },
      };
    }
    return {
      membership: {
        plan: 'free',
        planName: '基础版',
        expireAt: state.membership?.expireAt || '',
      },
      quota: {
        ...this.freeState().quota,
        ...state.quota,
      },
    };
  }

  private freeState(): MembershipState {
    return {
      membership: {
        plan: 'free',
        planName: '基础版',
        expireAt: '',
      },
      quota: {
        aiFilterTotal: 100,
        aiFilterUsed: 78,
        resumeDownloadTotal: 20,
        resumeDownloadUsed: 13,
        campusTalkTotal: 0,
        campusTalkUsed: 0,
      },
    };
  }

  private proState(): MembershipState {
    return {
      membership: {
        plan: 'pro',
        planName: '专业版',
        expireAt: this.expireDate(),
      },
      quota: {
        aiFilterTotal: 10000,
        aiFilterUsed: 7800,
        resumeDownloadTotal: 2000,
        resumeDownloadUsed: 1280,
        campusTalkTotal: 50,
        campusTalkUsed: 26,
      },
    };
  }

  private expireDate(): string {
    const date = new Date();
    date.setDate(date.getDate() + 30);
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }
}
