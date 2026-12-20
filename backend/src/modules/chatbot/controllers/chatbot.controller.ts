import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { ChatMessageDto } from '../dto/chat-message.dto';
import { ChatbotService } from '../services/chatbot.service';

@ApiTags('Haazir support')
@ApiBearerAuth()
@Controller('chatbot')
@Roles(UserRole.CUSTOMER)
export class ChatbotController {
  constructor(private readonly chatbot: ChatbotService) {}

  @Get('status')
  status() {
    return this.chatbot.status();
  }

  @Post('message')
  @HttpCode(200)
  message(@CurrentUser() user: AuthenticatedUser, @Body() body: ChatMessageDto) {
    return this.chatbot.reply(user.id, body.message);
  }
}
