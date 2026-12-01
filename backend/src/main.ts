import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 4000;
  const apiPrefix = configService.get<string>('API_PREFIX') || 'api/v1';

  // Global API Prefix (/api/v1)
  app.setGlobalPrefix(apiPrefix);

  // Global DTO Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Cross-Origin Resource Sharing (CORS)
  const corsOrigin = configService.get<string>('CORS_ORIGIN') || 'http://localhost:3000';
  app.enableCors({
    origin: corsOrigin.split(',').map((origin) => origin.trim()),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  // Swagger OpenAPI Documentation Harness
  const swaggerConfig = new DocumentBuilder()
    .setTitle('MediCare ERP API')
    .setDescription(
      'Production-Ready Multi-Tenant Pharmacy Management SaaS Platform for the Indian Retail Market.\n\n' +
        'Includes modules for Auth, Medicines, Batches, Inventory, Sales (POS), Purchases, Suppliers, Customers, Returns, Reports, Real-Time WebSockets, and Auditing.',
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter JWT Access Token',
        in: 'header',
      },
      'JWT-auth',
    )
    .addTag('Health & Telemetry', 'Liveness, readiness, and system performance probes')
    .addTag('Authentication', 'Tenant registration, user login, token refresh, and user profile')
    .addTag('Medicines & Batches', 'Indian pharmaceutical drug master catalog, HSN, and Schedule categories')
    .addTag('Inventory & Warehousing', 'FEFO stock valuation, batch balances, and stock adjustments')
    .addTag('Sales & POS', 'High-speed billing, thermal receipts, and GST calculation')
    .addTag('Purchases & GRN', 'Supplier procurement, purchase invoices, and input GST')
    .addTag('Customers & Ledgers', 'Customer CRM, doctor prescriber logs, and credit tracking')
    .addTag('Returns & Refunds', 'Customer sales returns and supplier debit notes')
    .addTag('Reports & Analytics', 'GSTR-1, sales, profit, and Schedule H1 registers')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: 'MediCare ERP — API Documentation',
    customCss: '.swagger-ui .topbar { display: none }',
  });

  await app.listen(port);
  logger.log(`🚀 MediCare ERP Backend is running on: http://localhost:${port}/${apiPrefix}`);
  logger.log(`📖 Swagger API Documentation available at: http://localhost:${port}/api/docs`);
}

bootstrap();
