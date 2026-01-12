// parseur de messages binaires 

#pragma once

#include "CoreMinimal.h"
#include "Network/MessageTypes.h"

// classe utilitaire pour encoder/décoder les messages binaires
class CLIMATIC_API FMessageParser
{
public:
	// encodage d'un message avec header (type + size + data)
	static TArray<uint8> EncodeMessage(int32 Type, const TArray<uint8>& Data);
	
	// décodage d'un message reçu
	static bool DecodeMessage(const TArray<uint8>& Buffer, int32& OutType, int32& OutSize, TArray<uint8>& OutData);
	
	// parsing d'un batch (plusieurs packets du même type)
	static bool ParseBatchPacket(const TArray<uint8>& Buffer, int32& OutPacketType, TArray<TArray<uint8>>& OutPackets);
	
	// parsing des différents types de packets
	static TArray<FLobbyInfo> ParseLobbyList(const TArray<uint8>& Buffer);
	static FPacketLobbyJoined ParseLobbyJoined(const TArray<uint8>& Buffer);
	static FEntityState ParseEntityState(const TArray<uint8>& Buffer, int32 Offset = 0);
	static FPacketEntityMove ParseEntityMove(const TArray<uint8>& Buffer, int32 Offset = 0);
	static int32 ParseEntityDelete(const TArray<uint8>& Buffer);
	
	// encodage des messages client -> serveur
	static TArray<uint8> EncodeJoinLobby(int32 LobbyId);

private:
	// helpers pour lire/écrire des types primitifs (little endian)
	static int32 ReadInt32(const TArray<uint8>& Buffer, int32 Offset);
	static float ReadFloat(const TArray<uint8>& Buffer, int32 Offset);
	static FString ReadString(const TArray<uint8>& Buffer, int32 Offset, int32 MaxLength);
	static void WriteInt32(TArray<uint8>& Buffer, int32 Offset, int32 Value);
};
