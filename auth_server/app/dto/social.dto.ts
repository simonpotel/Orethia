import { IsInt, Min, IsString, MinLength, MaxLength, IsOptional } from 'class-validator';

// social: friend request dto
export class FriendRequestDto {
    @IsString()
    @MinLength(2)
    @MaxLength(32)
    pseudo: string;
}

export class FriendRequestAcceptDto {
    @IsInt()
    @Min(1)
    user_id: number;
}

export class FriendRequestRejectDto {
    @IsInt()
    @Min(1)
    user_id: number;
}

export class FriendRemoveDto {
    @IsInt()
    @Min(1)
    user_id: number;
}

export class FriendRequestCancelDto {
    @IsInt()
    @Min(1)
    user_id: number;
}

export class FriendSearchDto {
    @IsString()
    @MinLength(2)
    @MaxLength(32)
    query: string;

    @IsOptional()
    @IsInt()
    @Min(1)
    limit?: number;
}

export class FriendMarkAsReadDto {
    @IsInt()
    @Min(1)
    friend_id: number;
}

// social: send message dto
export class SendFriendMessageDto {
    @IsString()
    @MinLength(1)
    @MaxLength(2000)
    body: string;
}

export class PrivateMessageDto {
    @IsInt()
    @Min(1)
    to_user_id: number;

    @IsString()
    @MinLength(1)
    @MaxLength(2000)
    body: string;

    @IsOptional()
    @IsString()
    @MaxLength(80)
    client_message_id?: string;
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

export class LobbyInviteDto {
    @IsInt()
    @Min(1)
    to_user_id: number;

    @IsInt()
    @Min(0)
    lobby_id: number;

    @IsOptional()
    @IsString()
    @MinLength(6)
    @MaxLength(6)
    lobby_code?: string;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    message?: string;
}

