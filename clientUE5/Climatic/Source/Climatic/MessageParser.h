#pragma once

#include "CoreMinimal.h"
#include "MessageTypes.h"

class CLIMATIC_API FMessageParser
{
public:
	static TArray<uint8> EncodeMessage(int32 Type, const TArray<uint8>& Data = TArray<uint8>());
	static bool DecodeMessage(const TArray<uint8>& Buffer, int32& OutType, int32& OutSize, TArray<uint8>& OutData);
	static bool ParseBatchPacket(const TArray<uint8>& Buffer, int32& OutPacketType, TArray<TArray<uint8>>& OutPackets);
	static TArray<FLobbyInfo> ParseLobbyList(const TArray<uint8>& Buffer);
	static FPacketLobbyJoined ParseLobbyJoined(const TArray<uint8>& Buffer);
	static FEntityState ParseEntityState(const TArray<uint8>& Buffer, int32 Offset = 0);
	static FPacketEntityMove ParseEntityMove(const TArray<uint8>& Buffer, int32 Offset = 0);
	static int32 ParseEntityDelete(const TArray<uint8>& Buffer);
	static TArray<uint8> EncodeJoinLobby(int32 LobbyId);

private:
	static int32 ReadInt32(const TArray<uint8>& Buffer, int32 Offset);
	static float ReadFloat(const TArray<uint8>& Buffer, int32 Offset);
	static FString ReadString(const TArray<uint8>& Buffer, int32 Offset, int32 MaxLength);
	static void WriteInt32(TArray<uint8>& Buffer, int32 Offset, int32 Value);
};
