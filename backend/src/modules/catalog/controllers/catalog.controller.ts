import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { PageQuery } from '../../../common/dto/page.query';
import {
  CreateCategoryDto,
  CreateServiceDto,
  UpdateCategoryDto,
  UpdateServiceDto,
} from '../dto/catalog.dto';
import { ServiceListQuery } from '../dto/service-list.query';
import { CatalogService } from '../services/catalog.service';

@ApiTags('Catalog')
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}
  @Public() @Get('categories') categories(@Query() query: PageQuery) {
    return this.catalog.categories(query);
  }
  @Public() @Get('services') services(@Query() query: ServiceListQuery) {
    return this.catalog.services(query);
  }
  @Roles(UserRole.ADMIN) @Get('admin/categories') adminCategories(@Query() query: PageQuery) {
    return this.catalog.categories(query, true);
  }
  @Roles(UserRole.ADMIN) @Get('admin/services') adminServices(@Query() query: ServiceListQuery) {
    return this.catalog.services(query, true);
  }
  @Roles(UserRole.ADMIN) @Post('categories') createCategory(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCategoryDto,
  ) {
    return this.catalog.createCategory(user.id, dto);
  }
  @Roles(UserRole.ADMIN) @Patch('categories/:id') updateCategory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.catalog.updateCategory(user.id, id, dto);
  }
  @Roles(UserRole.ADMIN) @Delete('categories/:id') disableCategory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.catalog.updateCategory(user.id, id, { isActive: false });
  }
  @Roles(UserRole.ADMIN) @Post('services') createService(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateServiceDto,
  ) {
    return this.catalog.createService(user.id, dto);
  }
  @Roles(UserRole.ADMIN) @Patch('services/:id') updateService(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateServiceDto,
  ) {
    return this.catalog.updateService(user.id, id, dto);
  }
  @Roles(UserRole.ADMIN) @Delete('services/:id') disableService(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.catalog.updateService(user.id, id, { isActive: false });
  }
}
