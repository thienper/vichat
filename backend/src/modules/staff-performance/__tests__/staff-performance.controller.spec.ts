import { ForbiddenException, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { StaffRolesGuard } from '../../staff/staff-roles.guard';
import { StaffPerformanceController } from '../staff-performance.controller';
import { StaffPerformanceService } from '../staff-performance.service';

describe('StaffPerformanceController', () => {
  let controller: StaffPerformanceController;
  const service = { getSummary: jest.fn(), getStaffDetail: jest.fn() };
  const user = { id: 'owner', tenantId: 't1', role: 'orgadmin' };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StaffPerformanceController],
      providers: [{ provide: StaffPerformanceService, useValue: service }, StaffRolesGuard],
    }).compile();
    controller = module.get(StaffPerformanceController);
  });

  it('getSummary truyền tenantId của người dùng', async () => {
    service.getSummary.mockResolvedValue({ staff: [] });
    await controller.getSummary(user, { preset: 'month' });
    expect(service.getSummary).toHaveBeenCalledWith('t1', { preset: 'month' });
  });

  it('getStaffCustomers truyền staffId + tenantId', async () => {
    service.getStaffDetail.mockResolvedValue({ customers: [] });
    await controller.getStaffCustomers(user, { staffId: 's1' }, { preset: 'today' });
    expect(service.getStaffDetail).toHaveBeenCalledWith('t1', 's1', { preset: 'today' });
  });

  describe('phân quyền: chỉ orgadmin', () => {
    const guard = new StaffRolesGuard(new Reflector());
    type Handler = (...args: never[]) => unknown;
    const ctxFor = (role?: string, handler: Handler = controller.getSummary): ExecutionContext =>
      ({
        getHandler: () => handler,
        getClass: () => StaffPerformanceController,
        switchToHttp: () => ({ getRequest: () => ({ user: role ? { role } : undefined }) }),
      }) as unknown as ExecutionContext;

    it('cho phép orgadmin', () => {
      expect(guard.canActivate(ctxFor('orgadmin'))).toBe(true);
    });

    it.each(['manager', 'staff'])('chặn %s', (role) => {
      expect(() => guard.canActivate(ctxFor(role))).toThrow(ForbiddenException);
      expect(() => guard.canActivate(ctxFor(role, controller.getStaffCustomers))).toThrow(ForbiddenException);
    });

    it('chặn khi không có role', () => {
      expect(() => guard.canActivate(ctxFor(undefined))).toThrow(ForbiddenException);
    });
  });
});
