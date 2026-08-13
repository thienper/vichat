import { Test, TestingModule } from '@nestjs/testing';
import { CustomerController } from '../customer.controller';
import { CustomerService } from '../customer.service';
import { PrismaService } from '../../../infra/prisma.service';
import { StaffService } from '../../staff/staff.service';
import { Request } from 'express';

describe('CustomerController', () => {
  let controller: CustomerController;
  let service: CustomerService;

  const mockCustomerService = {
    getCustomers: jest.fn(),
    getCustomerDetail: jest.fn(),
    updateCustomer: jest.fn(),
    addNote: jest.fn(),
    deleteNote: jest.fn(),
    getCustomerGroups: jest.fn(),
    createCustomerGroup: jest.fn(),
    deleteCustomerGroup: jest.fn(),
  };

  const mockPrismaService = {
    tenant: {
      findFirst: jest.fn().mockResolvedValue({ id: 'tenant-1' }),
    },
  };

  const mockStaffService = {
    getAccessibleChannelIds: jest.fn(),
  };

  const mockRequest = {
    headers: {},
    user: { tenantId: 'tenant-1', id: 'user-1' },
  } as unknown as Request;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CustomerController],
      providers: [
        { provide: CustomerService, useValue: mockCustomerService },
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: StaffService, useValue: mockStaffService },
      ],
    }).compile();

    controller = module.get<CustomerController>(CustomerController);
    service = module.get<CustomerService>(CustomerService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getCustomers', () => {
    it('should call service.getCustomers with tenantId and query', async () => {
      mockCustomerService.getCustomers.mockResolvedValue({ customers: [], total: 0 });

      const result = await controller.getCustomers(mockRequest, { stage: 'quoted' });

      expect(result).toEqual({ customers: [], total: 0 });
      expect(mockCustomerService.getCustomers).toHaveBeenCalledWith('tenant-1', { stage: 'quoted' }, undefined, undefined);
    });
  });

  describe('createCustomerGroup', () => {
    it('should call service.createCustomerGroup', async () => {
      mockCustomerService.createCustomerGroup.mockResolvedValue({ id: 'group-1', name: 'Group 1' });

      const result = await controller.createCustomerGroup(mockRequest, { name: 'Group 1' });

      expect(result).toEqual({ id: 'group-1', name: 'Group 1' });
      expect(mockCustomerService.createCustomerGroup).toHaveBeenCalledWith('tenant-1', { name: 'Group 1' });
    });
  });
});
