import { IsEmail, IsString, MinLength, MaxLength, Matches, IsOptional } from 'class-validator';

// register data transfer object
export class RegisterDto {
    @IsEmail()
    @Matches(/@orethia\.com$/, { message: 'Accès non autorisé.' })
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
    @Matches(/@orethia\.com$/, { message: 'only @orethia.com email addresses are allowed' })
    email: string;

    @IsString()
    @MaxLength(128)
    password: string;

    @IsOptional()
    @IsString()
    @MaxLength(200)
    device_label?: string;
}
