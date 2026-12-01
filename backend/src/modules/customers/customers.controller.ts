import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CustomersService } from './customers.service';
import { CreateCustomerDto, UpdateCustomerDto, RecordCustomerPaymentDto } from './dto/customer.dto';
import { CurrentTenant, CurrentStore, Roles } from '../../common/decorators';
import { UserRoleType } from '@prisma/client';

@ApiTags('Customers & CRM')
@ApiBearerAuth('JWT-auth')
@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  @Roles(UserRoleType.ADMIN, UserRoleType.CASHIER, UserRoleType.PHARMACIST)
  @ApiOperation({ summary: 'Register a new customer profile' })
  @ApiResponse({ status: 201, description: 'Customer created.' })
  create(@CurrentTenant() tenantId: string, @Body() dto: CreateCustomerDto) {
    return this.customersService.create(tenantId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List customers with search and credit balance' })
  findAll(@CurrentTenant() tenantId: string, @Query('search') search?: string) {
    return this.customersService.findAll(tenantId, search);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get customer profile and recent purchase history' })
  findOne(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.customersService.findOne(tenantId, id);
  }

  @Get(':id/ledger')
  @ApiOperation({ summary: 'Get customer credit ledger audit trail' })
  getLedger(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.customersService.getLedger(tenantId, id);
  }

  @Post(':id/payment')
  @Roles(UserRoleType.ADMIN, UserRoleType.CASHIER, UserRoleType.ACCOUNTANT)
  @ApiOperation({ summary: 'Record customer payment against credit balance' })
  recordPayment(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
    @Param('id') id: string,
    @Body() dto: RecordCustomerPaymentDto,
  ) {
    return this.customersService.recordPayment(tenantId, id, storeId, dto);
  }

  @Patch(':id')
  @Roles(UserRoleType.ADMIN, UserRoleType.CASHIER)
  @ApiOperation({ summary: 'Update customer contact information or credit limit' })
  update(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCustomerDto,
  ) {
    return this.customersService.update(tenantId, id, dto);
  }
}
