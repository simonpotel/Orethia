import { IsString, Matches, MaxLength } from 'class-validator';

export class UpdateAvatarDto {
    @IsString()
    @MaxLength(255)
    @Matches(/^\/avatars\/[A-Za-z0-9_-]+-(blue|green|orange|purple|vert)\.webp$/, {
        message: 'invalid avatar',
    })
    avatar: string;
}
