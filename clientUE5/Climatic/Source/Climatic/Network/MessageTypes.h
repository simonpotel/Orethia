// types de messages réseau

#pragma once

#include "CoreMinimal.h"

// types de messages (communs entre serveur c++ et clients)
namespace EMessageType
{
	constexpr int32 PING = 0x1;
	constexpr int32 PONG = 0x2;
	constexpr int32 JOIN_LOBBY = 0x3;
	constexpr int32 S2C_LOBBY_LIST = 0x4;
	constexpr int32 S2C_LOBBY_JOINED = 0x5;
	constexpr int32 S2C_ENTITY_CREATE = 0x7;
	constexpr int32 S2C_ENTITY_UPDATE = 0x8;
	constexpr int32 S2C_ENTITY_DELETE = 0x9;
	constexpr int32 S2C_BATCH = 0xA;
	constexpr int32 S2C_ENTITY_MOVE = 0xB;
	constexpr int32 C2S_CHAT_SEND = 0xC;
	constexpr int32 S2C_CHAT_LIST = 0xD;
	constexpr int32 S2C_CHAT_NEW = 0xE;
}

// information sur un lobby
struct FLobbyInfo
{
	int32 Id = 0;
	int32 PlayerCount = 0;
	int32 MaxPlayers = 0;
};

// réponse à la demande de rejoindre un lobby
struct FPacketLobbyJoined
{
	int32 LobbyId = 0;
	bool bSuccess = false;
	int32 PlayerId = 0;
};

// état complet d'une entité (création/mise à jour)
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

// paquet de mouvement d'entité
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
