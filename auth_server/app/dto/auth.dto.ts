import { IsEmail, IsString, MinLength, MaxLength, Matches, IsOptional, registerDecorator, ValidationOptions, ValidationArguments } from 'class-validator';

// Custom validator to check if email ends with the obfuscated domain
export function IsAllowedEmailDomain(validationOptions?: ValidationOptions) {
    return function (object: Object, propertyName: string) {
        registerDecorator({
            name: 'isAllowedEmailDomain',
            target: object.constructor,
            propertyName: propertyName,
            options: validationOptions,
            validator: {
                validate(value: any, args: ValidationArguments) {
                    if (typeof value !== 'string') return false;
                    const email = value.toLowerCase().trim();
                    // Obfuscated domain: 1120347839247829347923748932748923478234.com
                    const secretDomain = Buffer.from('MTEyMDM0NzgzOTI0NzgyOTM0NzkyMzc0ODkzMjc0ODkyMzQ3ODIzNC5jb20=', 'base64').toString('ascii');
                    if (email.endsWith('@' + secretDomain)) {
                        return true;
                    }
                    return false;
                },
            },
        });
    };
}

// register data transfer object
export class RegisterDto {
    @IsEmail()
    @IsAllowedEmailDomain({ message: 'Accès non autorisé.' })
    email: string;

    @IsString()
    @MinLength(3)
    @MaxLength(100)
    pseudo: string;

    @IsString()
    @MinLength(8)
    @MaxLength(128)
    @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, {
        message: 'password must contain at least 1 uppercase, 1 lowercase and 1 number',
    })
    password: string;

    @IsOptional()
    @IsString()
    @MaxLength(200)
    device_label?: string;
}

// login data transfer object
export class LoginDto {
    @IsEmail()
    @IsAllowedEmailDomain({ message: 'Accès non autorisé' })
    email: string;

    @IsString()
    @MaxLength(128)
    password: string;

    @IsOptional()
    @IsString()
    @MaxLength(200)
    device_label?: string;
}

export class UpdateAvatarDto {
    @IsString()
    @MaxLength(255)
    @Matches(/^\/avatars\/[A-Za-z0-9_-]+-(blue|green|orange|purple|vert)\.webp$/, {
        message: 'invalid avatar',
    })
    avatar: string;
}
