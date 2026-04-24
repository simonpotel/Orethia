import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app/app.module';

function corsOriginValidator(): ((origin: string | undefined, cb: (err: Error | null, allow?: boolean) => void) => void) | string[] {
    // Production: strict allow-list only
    if (process.env.NODE_ENV === 'production') {
        const origins = process.env.CORS_ORIGINS;
        if (origins) {
            return origins.split(',').map((o) => o.trim());
        }
        return ['https://orethia.com', 'https://auth.orethia.com'];
    }

    // Local/dev: allow localhost/127.0.0.1 from any port (incl. http://localhost:3040)
    const allowLocal = (origin: string | undefined): boolean => {
        if (!origin) return true;
        try {
            const { protocol, hostname } = new URL(origin);
            if (protocol !== 'http:' && protocol !== 'https:') return false;
            
            // On autorise localhost, l'IP locale et les IPs du réseau (192.168.x.x)
            return hostname === 'localhost' || 
                   hostname === '127.0.0.1' || 
                   hostname === '192.168.1.10' ||
                   hostname.startsWith('192.168.');
        } catch {
            return false;
        }
    };

    return (origin, cb) => cb(null, allowLocal(origin));
}

// utilisé dans l'app normale + dans les tests http
export function configureAppSecurity(app: any): void {
    app.use(helmet());
    // prod: orethia + auth subdomain only; local: any localhost/127.* origin
    app.enableCors({
        origin: corsOriginValidator(),
        // bearer-token auth: no cookies, so no credentialed requests needed
        credentials: false,
    });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
}

async function bootstrap() {
    const app = await NestFactory.create(AppModule);
    configureAppSecurity(app);
    await app.listen(3043);
}
// évite de démarrer le serveur quand ce fichier est importé par des tests
if (require.main === module) {
    bootstrap();
}
