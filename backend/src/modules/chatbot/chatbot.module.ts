import { Module } from '@nestjs/common';
import { ChatbotController } from './controllers/chatbot.controller';
import { AnthropicClassifierService } from './services/anthropic-classifier.service';
import { ChatbotService } from './services/chatbot.service';

@Module({
  controllers: [ChatbotController],
  providers: [AnthropicClassifierService, ChatbotService],
})
export class ChatbotModule {}
