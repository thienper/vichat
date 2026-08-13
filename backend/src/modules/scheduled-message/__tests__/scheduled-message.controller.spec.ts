import { Test, TestingModule } from '@nestjs/testing';
import { ScheduledMessageController } from '../scheduled-message.controller';
import { ScheduledMessageService } from '../scheduled-message.service';
import { RepeatType } from '../dto/create-scheduled-message.dto';

describe('ScheduledMessageController', () => {
  let controller: ScheduledMessageController;
  let service: any;

  const mockService = {
    createScheduledMessage: jest.fn(),
    getScheduledMessagesByConversation: jest.fn(),
    updateScheduledMessage: jest.fn(),
    deleteScheduledMessage: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ScheduledMessageController],
      providers: [
        { provide: ScheduledMessageService, useValue: mockService },
      ],
    }).compile();

    controller = module.get<ScheduledMessageController>(ScheduledMessageController);
    service = module.get<ScheduledMessageService>(ScheduledMessageService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should call create method', async () => {
    const dto = {
      conversationId: 'conv-1',
      text: 'Test',
      scheduledAt: new Date().toISOString(),
      repeatType: RepeatType.ONCE,
    };
    mockService.createScheduledMessage.mockResolvedValue({ id: 'sm-1', ...dto });

    const res = await controller.create('tenant-1', 'user-1', dto);
    expect(res.id).toBe('sm-1');
    expect(mockService.createScheduledMessage).toHaveBeenCalledWith('tenant-1', 'user-1', dto);
  });

  it('should call getByConversation method', async () => {
    mockService.getScheduledMessagesByConversation.mockResolvedValue([]);

    const res = await controller.getByConversation('tenant-1', 'conv-1');
    expect(res).toEqual([]);
    expect(mockService.getScheduledMessagesByConversation).toHaveBeenCalledWith('tenant-1', 'conv-1');
  });

  it('should call update method', async () => {
    const dto = { text: 'Updated' };
    mockService.updateScheduledMessage.mockResolvedValue({ id: 'sm-1', text: 'Updated' });

    const res = await controller.update('tenant-1', 'sm-1', dto);
    expect(res.text).toBe('Updated');
    expect(mockService.updateScheduledMessage).toHaveBeenCalledWith('tenant-1', 'sm-1', dto);
  });

  it('should call delete method', async () => {
    mockService.deleteScheduledMessage.mockResolvedValue({ success: true });

    const res = await controller.delete('tenant-1', 'sm-1');
    expect(res).toEqual({ success: true });
    expect(mockService.deleteScheduledMessage).toHaveBeenCalledWith('tenant-1', 'sm-1');
  });
});
