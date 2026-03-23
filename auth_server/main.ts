import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app/app.module';

function corsOrigins(): string[] | boolean {
    if (process.env.NODE_ENV === 'production') {
        return ['https://orethia.com', 'https://auth.orethia.com'];
    }
    const raw = process.env.CORS_ORIGINS?.trim();
    if (raw) {
        return raw.split(',').map((o) => o.trim()).filter(Boolean);
    }
    return ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'];
}

async function bootstrap() {
    const app = await NestFactory.create(AppModule);
    app.use(helmet());
    // production: orethia + auth subdomain only; otherwise env list or local dev defaults
    app.enableCors({
        origin: corsOrigins(),
        credentials: true,
    });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    await app.listen(3043);
}
bootstrap();
