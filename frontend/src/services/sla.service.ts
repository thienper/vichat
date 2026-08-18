import { ApiService } from './api.service';

export interface SlaConfig {
  enabled: boolean;
  firstResponseMinutes: number;
}

export class SlaService {
  static async getConfig(): Promise<SlaConfig> {
    return ApiService.get('/sla');
  }

  /** Chỉ OrgAdmin — backend tự chặn role khác. */
  static async updateConfig(patch: Partial<SlaConfig>): Promise<SlaConfig> {
    return ApiService.put('/sla', patch);
  }
}
