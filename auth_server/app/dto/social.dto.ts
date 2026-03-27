import { IsInt, Min, IsString, MinLength, MaxLength, IsOptional } from 'class-validator';

// social: friend request dto
export class FriendRequestDto {
    @IsInt()
    @Min(1)
    user_id: number;
}

// social: send message dto
export class SendFriendMessageDto {
    @IsString()
    @MinLength(1)
    @MaxLength(2000)
    body: string;
}

export class ListMessagesQueryDto {
    @IsOptional()
    @IsInt()
    @Min(1)
    limit?: number;

    @IsOptional()
    @IsInt()
    @Min(1)
    before_id?: number;
}

