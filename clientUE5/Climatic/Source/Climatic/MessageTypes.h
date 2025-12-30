#pragma once

#include "CoreMinimal.h"

namespace EMessageType
{
	const int32 PING = 0x1;
	const int32 PONG = 0x2;
	const int32 JOIN_LOBBY = 0x3;
	const int32 S2C_LOBBY_LIST = 0x4;
	const int32 S2C_LOBBY_JOINED = 0x5;
	const int32 S2C_ENTITY_CREATE = 0x7;
	const int32 S2C_ENTITY_UPDATE = 0x8;
	const int32 S2C_ENTITY_DELETE = 0x9;
	const int32 S2C_BATCH = 0xA;
	const int32 S2C_ENTITY_MOVE = 0xB;
}

struct FLobbyInfo
{
	int32 Id = 0;
	int32 PlayerCount = 0;
	int32 MaxPlayers = 0;
};

struct FPacketLobbyJoined
{
	int32 LobbyId = 0;
	bool bSuccess = false;
	int32 PlayerId = 0;
};

struct FEntityState
{
	int32 Id = 0;
	FVector Position = FVector::ZeroVector;
	FRotator Rotation = FRotator::ZeroRotator;
	float Scale = 1.0f;
	int32 AnimId = 0;
	FVector Destination = FVector::ZeroVector;
	FVector Velocity = FVector::ZeroVector;
	int32 FinalAnimId = -1;
	FString ModelPath;
};

struct FPacketEntityMove
{
	int32 Id = 0;
	FVector Position = FVector::ZeroVector;
	FRotator Rotation = FRotator::ZeroRotator;
	FVector Destination = FVector::ZeroVector;
	FVector Velocity = FVector::ZeroVector;
	int32 MoveAnimId = 0;
	int32 FinalAnimId = -1;
};
